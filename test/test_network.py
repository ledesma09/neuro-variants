import pandas as pd
import pytest

from src.fetch_ppi import normalize_ppi_records
from src.network_metrics import compute_node_metrics


def test_normalize_ppi_records_scales_and_deduplicates():
    raw = [
        {"preferredName_A": "APP", "preferredName_B": "MAPT", "score": 850},
        {"preferredName_A": "APP", "preferredName_B": "MAPT", "score": 850},
        {"preferredName_A": "APP", "preferredName_B": "APP", "score": 999},
    ]
    df = normalize_ppi_records(raw)
    assert len(df) == 1
    assert df.loc[0, "protein_a"] == "APP"
    assert df.loc[0, "protein_b"] == "MAPT"
    assert df.loc[0, "score"] == pytest.approx(0.85)


def test_compute_node_metrics_filters_threshold_and_ranks():
    df = pd.DataFrame(
        [
            {"protein_a": "APP", "protein_b": "MAPT", "score": 0.90},
            {"protein_a": "APP", "protein_b": "PSEN1", "score": 0.80},
            {"protein_a": "MAPT", "protein_b": "SNCA", "score": 0.40},  # por debajo de 0.70
        ]
    )
    ranked = compute_node_metrics(df, score_threshold=0.70)
    assert ranked.loc[0, "gene_symbol"] == "APP"
    assert ranked.loc[0, "degree"] == 2
    assert "SNCA" not in set(ranked["gene_symbol"])