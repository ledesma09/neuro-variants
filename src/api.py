import logging
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.ai_annotator import summarize_hub_gene
from src.config import DEFAULT_SCORE_THRESHOLD, DEFAULT_SEED_GENES
from src.fetch_ppi import fetch_string_interactions
from src.network_metrics import compute_node_metrics

load_dotenv()
logger = logging.getLogger(__name__)

app = FastAPI(
    title="neuro_ppi_variants API",
    description="API de redes de interacción proteína-proteína (STRING) y síntesis funcional con IA.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PPINetworkRequest(BaseModel):
    genes: list[str] = Field(default_factory=lambda: list(DEFAULT_SEED_GENES))
    score_threshold: float = Field(default=DEFAULT_SCORE_THRESHOLD, ge=0.0, le=1.0)
    with_ai_summary: bool = Field(default=True)
    panel_name: Optional[str] = Field(default="Neurodegeneración (Panel Base)")


@app.get("/api/health")
def health_check() -> dict:
    return {"status": "ok", "service": "neuro_ppi_variants"}


@app.post("/api/ppi-network")
def analyze_ppi_network(payload: PPINetworkRequest) -> dict:
    cleaned_genes = [g.strip().upper() for g in payload.genes if g and g.strip()]
    if len(cleaned_genes) < 2:
        raise HTTPException(
            status_code=400,
            detail="Ingresa al menos 2 símbolos de genes válidos (ej. APP, MAPT, PSEN1).",
        )

    try:
        interactions_df = fetch_string_interactions(cleaned_genes)
        metrics_df = compute_node_metrics(
            interactions_df, score_threshold=payload.score_threshold
        )

        filtered_edges_df = interactions_df[
            interactions_df["score"] >= payload.score_threshold
        ].copy()

        nodes = []
        for _, row in metrics_df.iterrows():
            summary_text = None
            note_text = None
            if payload.with_ai_summary:
                try:
                    ai_res = summarize_hub_gene(
                        gene_symbol=row["gene_symbol"],
                        degree=int(row["degree"]),
                        betweenness=float(row["betweenness"]),
                    )
                    if ai_res:
                        summary_text = ai_res.evidence_summary
                        note_text = ai_res.confidence_note
                except Exception as ai_err:
                    logger.warning("No se pudo anotar %s con IA: %s", row["gene_symbol"], ai_err)

            nodes.append(
                {
                    "gene_symbol": row["gene_symbol"],
                    "degree": int(row["degree"]),
                    "betweenness": float(row["betweenness"]),
                    "evidence_summary": summary_text,
                    "confidence_note": note_text,
                }
            )

        edges = [
            {
                "source": row["protein_a"],
                "target": row["protein_b"],
                "score": float(row["score"]),
            }
            for _, row in filtered_edges_df.iterrows()
        ]

        return {
            "panel_name": payload.panel_name or "Panel Personalizado",
            "score_threshold": payload.score_threshold,
            "summary": {
                "total_seed_genes": len(set(cleaned_genes)),
                "active_nodes": len(nodes),
                "active_edges": len(edges),
                "top_hub": nodes[0]["gene_symbol"] if nodes else None,
            },
            "nodes": nodes,
            "edges": edges,
        }
    except Exception as error:
        logger.error("Error procesando red PPI: %s", error)
        raise HTTPException(
            status_code=502,
            detail=f"Error al consultar o procesar la red STRING: {error}",
        ) from error