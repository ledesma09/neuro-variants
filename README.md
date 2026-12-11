# neuro variants (`neuro_ppi_variants`)
### Protein-Protein Interaction (PPI) Network Analysis & AI Functional Synthesis in Neurology

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![NetworkX](https://img.shields.io/badge/Graph-NetworkX-2E7D32)](https://networkx.org/)
[![Google GenAI](https://img.shields.io/badge/AI-Google%20GenAI%20SDK-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Data Source](https://img.shields.io/badge/Data-STRING%20DB-6A1B9A)](https://string-db.org/)

## Overview

**neuro variants** (`neuro_ppi_variants`) is a bioinformatics and biomedical data science project that integrates **protein-protein interaction (PPI) network retrieval**, **deterministic graph centrality analysis**, and **structured AI functional synthesis** for candidate gene panels in neurology and neuro-oncology.

Given a set of candidate genes (e.g., Alzheimer's disease/tauopathies, epilepsy/channelopathies, or gliomas), the pipeline queries physical and functional protein interactions from the [STRING database API](https://string-db.org/), filters edges by a configurable confidence threshold, computes network topology metrics (`degree` and `betweenness` centrality), and optionally uses **Gemini + Pydantic** to generate concise, grounded functional summaries for each hub protein.

## Key Features

- **STRING API Integration & Caching (`src/fetch_ppi.py`):** Retrieves human (`species=9606`) PPI networks for any candidate gene list, normalizes interaction scores to `[0, 1]`, deduplicates pairs, and caches raw JSON responses locally in `data/raw/`.
- **Deterministic Graph Metrics (`src/network_metrics.py`):** Builds an undirected graph in `NetworkX` above the selected confidence threshold and ranks genes by **degree** and **normalized betweenness centrality**.
- **Structured AI Functional Synthesis (`src/ai_annotator.py` & `src/schemas.py`):** Uses `google-genai` (`gemini-3.5-flash-lite`) with strict Pydantic schemas (`GeneNetworkSummary`) to summarize each protein's network role strictly from computed graph metrics without fabricating clinical trials or unverified variants.
- **CLI Pipeline & CSV Export (`src/pipeline.py`):** Exports ranked node metrics and AI annotations to `data/processed/ppi_gene_rankings.csv`.
- **Interactive Neurology Web Workspace (`src/api.py` & `frontend/`):**
  - Preset gene panels (*Alzheimer & Taupatías*, *Epilepsia & Canalopatías*, *Neuro-Oncología (Gliomas)*) plus custom gene input.
  - Real-time STRING confidence threshold slider (`0.40–0.95`).
  - Interactive SVG synaptic topology graph where node size reflects connectivity and clicking any node inspects its metrics and AI synthesis.
  - One-click CSV export from the browser.

## Project Architecture

```text
neuro_ppi_variants/
├── data/
│   ├── raw/                   # Cached STRING API JSON responses
│   └── processed/             # Generated ppi_gene_rankings.csv
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Interactive SVG network graph, presets, and node inspector
│   │   ├── index.css          # Clean light neuro-tech styling
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── src/
│   ├── __init__.py
│   ├── ai_annotator.py        # Gemini structured annotation wrapper
│   ├── api.py                 # FastAPI endpoints (/api/health, /api/ppi-network)
│   ├── config.py              # Default seed genes, thresholds, and paths
│   ├── fetch_ppi.py           # STRING API client and score normalizer
│   ├── network_metrics.py     # NetworkX graph builder and centrality metrics
│   ├── pipeline.py            # End-to-end CLI pipeline
│   └── schemas.py             # Pydantic validation schemas
├── test/
│   └── test_network.py        # Unit tests (pytest)
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md

Installation and Setup
1. Clone the repository
Bash
git clone [https://github.com/YOUR-USERNAME/neuro_ppi_variants.git](https://github.com/YOUR-USERNAME/neuro_ppi_variants.git)
cd neuro_ppi_variants
2. Configure the Python environment
Windows (PowerShell):

PowerShell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
macOS / Linux:

Bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
3. Configure Environment Variables (Optional for AI Summaries)
Copy .env.example to .env and add your Gemini API key:

Fragmento de código
GEMINI_API_KEY=your_gemini_api_key_here
(The graph pipeline and web app still run deterministically if GEMINI_API_KEY is omitted.)

4. Install Frontend Dependencies
Bash
cd frontend
npm install
cd ..
Running the Project
Option A: CLI Pipeline & Tests
Run unit tests:

PowerShell
python -m pytest
Run the pipeline and export data/processed/ppi_gene_rankings.csv:

PowerShell
python -m src.pipeline
Option B: Interactive Web Application
Start the FastAPI backend and React frontend in two separate terminals:

Terminal 1 — FastAPI Backend (http://127.0.0.1:8000):

PowerShell
python -m uvicorn src.api:app --reload --port 8000
Terminal 2 — Vite Frontend (http://localhost:5173):

PowerShell
cd frontend
npm run dev
Current Scope & Limitations
Gene-level PPI focus: This initial release analyzes gene/protein-level interaction networks from STRING and ranks network hubs. Variant-level pathogenicity lookup (e.g., ClinVar / gnomAD SNV/indel annotation) is planned for a future release.

Exploratory research tool: Network centrality and AI-generated functional notes are exploratory aids for hypothesis generation and do not constitute clinical variant classification (ACMG/AMP) or medical advice.

Developed by Esmerlyn Ledesma Mateo — integrating bioinformatics, biomedical data science, and AI-assisted research software.