from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_RAW_DIR = BASE_DIR / "data" / "raw"
DATA_PROCESSED_DIR = BASE_DIR / "data" / "processed"

STRING_API_BASE = "https://string-db.org/api"
STRING_SPECIES_HUMAN = 9606
DEFAULT_SCORE_THRESHOLD = 0.70  # Equivalente a 700 en escala STRING (0-1000)

DEFAULT_SEED_GENES = [
    "APP",
    "MAPT",
    "PSEN1",
    "PSEN2",
    "APOE",
    "BACE1",
    "SNCA",
    "LRRK2",
]

DEFAULT_MODEL = "gemini-3.5-flash-lite"