from typing import Optional
from pydantic import BaseModel, Field


class GeneNetworkSummary(BaseModel):
    gene_symbol: str = Field(..., description="Símbolo oficial del gen o proteína.")
    degree: int = Field(..., ge=0, description="Número de interacciones filtradas.")
    betweenness: float = Field(
        ..., ge=0.0, description="Centralidad de intermediación."
    )
    evidence_summary: Optional[str] = Field(
        default=None,
        description="Síntesis funcional breve basada estrictamente en el contexto provisto.",
    )
    confidence_note: Optional[str] = Field(
        default=None,
        description="Limitaciones o aclaraciones sobre el dato.",
    )