import logging
from pathlib import Path
from typing import Iterable, Optional

import pandas as pd
from dotenv import load_dotenv

from src.ai_annotator import summarize_hub_gene
from src.config import DATA_PROCESSED_DIR, DEFAULT_SCORE_THRESHOLD, DEFAULT_SEED_GENES
from src.fetch_ppi import fetch_string_interactions
from src.network_metrics import compute_node_metrics

logger = logging.getLogger(__name__)


def run_ppi_pipeline(
    genes: Iterable[str] = DEFAULT_SEED_GENES,
    score_threshold: float = DEFAULT_SCORE_THRESHOLD,
    output_dir: Path = DATA_PROCESSED_DIR,
    with_ai_summary: bool = False,
) -> pd.DataFrame:
    """Ejecuta extracción PPI, cálculo de métricas y guardado en CSV."""
    load_dotenv()
    interactions = fetch_string_interactions(genes)
    metrics_df = compute_node_metrics(interactions, score_threshold=score_threshold)

    if with_ai_summary and not metrics_df.empty:
        summaries = []
        notes = []
        for _, row in metrics_df.iterrows():
            summary_obj = summarize_hub_gene(
                gene_symbol=row["gene_symbol"],
                degree=int(row["degree"]),
                betweenness=float(row["betweenness"]),
            )
            summaries.append(summary_obj.evidence_summary if summary_obj else None)
            notes.append(summary_obj.confidence_note if summary_obj else None)
        metrics_df["evidence_summary"] = summaries
        metrics_df["confidence_note"] = notes

    output_dir.mkdir(parents=True, exist_ok=True)
    out_csv = output_dir / "ppi_gene_rankings.csv"
    metrics_df.to_csv(out_csv, index=False, encoding="utf-8")
    logger.info("Métricas guardadas en %s", out_csv)
    return metrics_df


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    df = run_ppi_pipeline(with_ai_summary=True)
    print(df.to_string(index=False))