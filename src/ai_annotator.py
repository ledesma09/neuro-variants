import os
from typing import Optional

from google import genai
from google.genai import types

from src.config import DEFAULT_MODEL
from src.schemas import GeneNetworkSummary

SYSTEM_INSTRUCTION = (
    "Eres un asistente bioinformático riguroso. Resume el rol de un gen en redes "
    "de interacción proteica únicamente a partir de sus métricas de red y del "
    "contexto provisto. No inventes ensayos clínicos ni variantes no mencionadas."
)


def summarize_hub_gene(
    gene_symbol: str,
    degree: int,
    betweenness: float,
    model: str = DEFAULT_MODEL,
) -> Optional[GeneNetworkSummary]:
    """Genera resumen estructurado del nodo si GEMINI_API_KEY está configurada."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    client = genai.Client(api_key=api_key)
    prompt = (
        f"Gen: {gene_symbol}\n"
        f"Grado (interacciones filtradas): {degree}\n"
        f"Centralidad de intermediación: {betweenness}\n"
        "Redacta un resumen breve y una nota de limitación."
    )

    response = client.models.generate_content(
        model=model,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            response_schema=GeneNetworkSummary,
        ),
    )

    if response.parsed is not None:
        return response.parsed

    return GeneNetworkSummary(
        gene_symbol=gene_symbol,
        degree=degree,
        betweenness=betweenness,
        evidence_summary=(response.text or "").strip() or None,
    )