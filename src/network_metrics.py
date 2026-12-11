import networkx as nx
import pandas as pd

from src.config import DEFAULT_SCORE_THRESHOLD


def compute_node_metrics(
    interactions_df: pd.DataFrame,
    score_threshold: float = DEFAULT_SCORE_THRESHOLD,
) -> pd.DataFrame:
    """Filtra interacciones por umbral y calcula grado y centralidad por nodo."""
    required_cols = {"protein_a", "protein_b", "score"}
    if not required_cols.issubset(interactions_df.columns):
        raise ValueError(f"Faltan columnas requeridas: {required_cols}")

    if interactions_df.empty:
        return pd.DataFrame(columns=["gene_symbol", "degree", "betweenness"])

    filtered = interactions_df[interactions_df["score"] >= score_threshold].copy()
    graph = nx.Graph()

    for _, row in filtered.iterrows():
        u = str(row["protein_a"]).strip().upper()
        v = str(row["protein_b"]).strip().upper()
        w = float(row["score"])
        if u and v and u != v:
            graph.add_edge(u, v, weight=w)

    if graph.number_of_nodes() == 0:
        return pd.DataFrame(columns=["gene_symbol", "degree", "betweenness"])

    degrees = dict(graph.degree())
    betweenness = nx.betweenness_centrality(graph, weight=None, normalized=True)

    rows = [
        {
            "gene_symbol": node,
            "degree": int(degrees.get(node, 0)),
            "betweenness": round(float(betweenness.get(node, 0.0)), 4),
        }
        for node in graph.nodes()
    ]

    metrics_df = pd.DataFrame(rows)
    metrics_df = metrics_df.sort_values(
        by=["degree", "betweenness", "gene_symbol"],
        ascending=[False, False, True],
    ).reset_index(drop=True)
    return metrics_df