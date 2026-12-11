import json
import logging
from pathlib import Path
from typing import Iterable, Optional

import pandas as pd
import requests

from src.config import DATA_RAW_DIR, STRING_API_BASE, STRING_SPECIES_HUMAN

logger = logging.getLogger(__name__)


def fetch_string_interactions(
    genes: Iterable[str],
    species: int = STRING_SPECIES_HUMAN,
    cache_dir: Path = DATA_RAW_DIR,
    use_cache: bool = True,
) -> pd.DataFrame:
    """Consulta interacciones proteína-proteína en STRING y devuelve un DataFrame."""
    cleaned_genes = sorted({g.strip().upper() for g in genes if g and g.strip()})
    if not cleaned_genes:
        raise ValueError("La lista de genes no puede estar vacía.")

    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_file = cache_dir / f"string_ppi_{species}_{'_'.join(cleaned_genes)}.json"

    if use_cache and cache_file.exists():
        raw_records = json.loads(cache_file.read_text(encoding="utf-8"))
        return normalize_ppi_records(raw_records)

    url = f"{STRING_API_BASE}/json/network"
    params = {
        "identifiers": "\r".join(cleaned_genes),
        "species": species,
        "caller_identity": "neuro_ppi_variants",
    }

    response = requests.post(url, data=params, timeout=20)
    response.raise_for_status()
    raw_records = response.json()

    cache_file.write_text(json.dumps(raw_records, indent=2), encoding="utf-8")
    return normalize_ppi_records(raw_records)


def normalize_ppi_records(records: list[dict]) -> pd.DataFrame:
    """Normaliza registros crudos de STRING a columnas estándar."""
    if not records:
        return pd.DataFrame(columns=["protein_a", "protein_b", "score"])

    rows = []
    for item in records:
        prot_a = str(item.get("preferredName_A") or item.get("protein_a") or "").strip().upper()
        prot_b = str(item.get("preferredName_B") or item.get("protein_b") or "").strip().upper()
        raw_score = item.get("score", 0.0)
        try:
            score = float(raw_score)
        except (TypeError, ValueError):
            score = 0.0

        # STRING a veces devuelve score en 0-1000
        if score > 1.0:
            score = round(score / 1000.0, 4)

        if prot_a and prot_b and prot_a != prot_b:
            rows.append({"protein_a": prot_a, "protein_b": prot_b, "score": score})

    if not rows:
        return pd.DataFrame(columns=["protein_a", "protein_b", "score"])

    df = pd.DataFrame(rows)
    df = df.drop_duplicates(subset=["protein_a", "protein_b"]).reset_index(drop=True)
    return df