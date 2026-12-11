import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = "http://127.0.0.1:8000";

const NEURO_PANELS = [
  {
    id: "neurodegeneration",
    label: "Alzheimer & Taupatías",
    genes: ["APP", "MAPT", "PSEN1", "PSEN2", "APOE", "BACE1", "SNCA", "LRRK2"],
  },
  {
    id: "epilepsy",
    label: "Epilepsia & Canalopatías",
    genes: ["SCN1A", "SCN2A", "KCNQ2", "STXBP1", "GABRA1", "GRIN2A", "DEPDC5", "MTOR"],
  },
  {
    id: "glioma",
    label: "Neuro-Oncología (Gliomas)",
    genes: ["IDH1", "TP53", "ATRX", "EGFR", "PTEN", "BRAF", "TERT", "NF1"],
  },
];

function NeuroSynapseLogo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="neuroGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="50%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#neuroGrad)" fillOpacity="0.12" stroke="url(#neuroGrad)" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="5.5" fill="url(#neuroGrad)" />
      <circle cx="10" cy="11" r="2.6" fill="#0284C7" />
      <circle cx="30" cy="11" r="2.6" fill="#4F46E5" />
      <circle cx="10" cy="29" r="2.6" fill="#0D9488" />
      <circle cx="30" cy="29" r="2.6" fill="#0284C7" />
      <circle cx="20" cy="8" r="2" fill="#4F46E5" />
      <line x1="12" y1="12.5" x2="16" y2="16.2" stroke="url(#neuroGrad)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="28" y1="12.5" x2="24" y2="16.2" stroke="url(#neuroGrad)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="12" y1="27.5" x2="16" y2="23.8" stroke="url(#neuroGrad)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="28" y1="27.5" x2="24" y2="23.8" stroke="url(#neuroGrad)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="20" y1="10" x2="20" y2="14.5" stroke="url(#neuroGrad)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PPINetworkGraph({ nodes, edges, selectedGene, onSelectGene }) {
  const layout = useMemo(() => {
    const width = 540;
    const height = 380;
    const cx = width / 2;
    const cy = height / 2;
    const radius = 132;

    const positions = {};
    nodes.forEach((node, idx) => {
      if (idx === 0 && nodes.length > 2) {
        // El nodo hub principal va al centro como soma neuronal
        positions[node.gene_symbol] = { x: cx, y: cy };
      } else {
        const ringCount = nodes.length > 2 ? nodes.length - 1 : nodes.length;
        const ringIndex = nodes.length > 2 ? idx - 1 : idx;
        const angle = (2 * Math.PI * ringIndex) / Math.max(ringCount, 1) - Math.PI / 2;
        positions[node.gene_symbol] = {
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
        };
      }
    });

    return { width, height, positions };
  }, [nodes]);

  if (!nodes.length) {
    return (
      <div className="empty-graph">
        No hay interacciones por encima del umbral seleccionado. Baja el umbral de confianza STRING para visualizar conexiones.
      </div>
    );
  }

  const maxDegree = Math.max(...nodes.map((n) => n.degree), 1);

  return (
    <div className="graph-wrapper">
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="ppi-svg"
        role="img"
        aria-label="Grafo interactivo de interacciones proteína-proteína"
      >
        <defs>
          <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Aristas sinápticas */}
        {edges.map((edge, idx) => {
          const p1 = layout.positions[edge.source];
          const p2 = layout.positions[edge.target];
          if (!p1 || !p2) return null;

          const isHighlighted =
            selectedGene === edge.source || selectedGene === edge.target;

          return (
            <g key={`${edge.source}-${edge.target}-${idx}`}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isHighlighted ? "#4F46E5" : "#94A3B8"}
                strokeOpacity={isHighlighted ? 0.9 : 0.45}
                strokeWidth={isHighlighted ? 2.8 : 1.6}
              />
            </g>
          );
        })}

        {/* Nodos proteicos */}
        {nodes.map((node) => {
          const pos = layout.positions[node.gene_symbol];
          if (!pos) return null;

          const isSelected = selectedGene === node.gene_symbol;
          const r = 16 + (node.degree / maxDegree) * 11;

          return (
            <g
              key={node.gene_symbol}
              className="ppi-node"
              transform={`translate(${pos.x}, ${pos.y})`}
              onClick={() => onSelectGene(node.gene_symbol)}
              style={{ cursor: "pointer" }}
            >
              {isSelected && <circle r={r + 12} fill="url(#hubGlow)" />}
              <circle
                r={r}
                fill={isSelected ? "#4F46E5" : "#0284C7"}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text
                y="4"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="700"
              >
                {node.gene_symbol}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="graph-hint">
        Haz clic sobre cualquier nodo proteico para inspeccionar su centralidad y anotación funcional.
      </p>
    </div>
  );
}

export default function App() {
  const [panelName, setPanelName] = useState(NEURO_PANELS[0].label);
  const [genesText, setGenesText] = useState(NEURO_PANELS[0].genes.join(", "));
  const [threshold, setThreshold] = useState(0.7);
  const [withAi, setWithAi] = useState(true);

  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "success" | "error"
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [selectedGene, setSelectedGene] = useState(null);

  async function runAnalysis(customGenesList, customPanelName, customThreshold = threshold, customWithAi = withAi) {
    setStatus("loading");
    setErrorMsg("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/ppi-network`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          genes: customGenesList,
          score_threshold: Number(customThreshold),
          with_ai_summary: customWithAi,
          panel_name: customPanelName,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.detail || "No se pudo analizar la red PPI.");
      }

      setResult(payload);
      setSelectedGene(payload.nodes?.[0]?.gene_symbol || null);
      setStatus("success");
    } catch (err) {
      setErrorMsg(err.message || "Error de conexión con la API.");
      setStatus("error");
    }
  }

  useEffect(() => {
    runAnalysis(NEURO_PANELS[0].genes, NEURO_PANELS[0].label, 0.7, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFormSubmit(e) {
    e.preventDefault();
    const parsedGenes = genesText
      .split(/[\s,;]+/)
      .map((g) => g.trim().toUpperCase())
      .filter(Boolean);

    runAnalysis(parsedGenes, panelName || "Panel Personalizado");
  }

  function handleSelectPreset(panel) {
    setPanelName(panel.label);
    setGenesText(panel.genes.join(", "));
    runAnalysis(panel.genes, panel.label);
  }

  function downloadCsv() {
    if (!result?.nodes?.length) return;
    const headers = ["gene_symbol", "degree", "betweenness", "evidence_summary", "confidence_note"];
    const rows = result.nodes.map((n) =>
      headers
        .map((h) => `"${String(n[h] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "neuro_ppi_rankings.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeNode =
    result?.nodes?.find((n) => n.gene_symbol === selectedGene) || result?.nodes?.[0] || null;

  return (
    <div className="neuro-page">
      <header className="neuro-header">
        <div className="brand-row">
          <NeuroSynapseLogo size={38} />
          <div>
            <h1>Neuro Variants</h1>
            <p>Redes de Interacción Proteína-Proteína &amp; Priorización Sináptica con IA</p>
          </div>
        </div>

        <div className="preset-pills" role="group" aria-label="Paneles neurológicos">
          {NEURO_PANELS.map((panel) => (
            <button
              key={panel.id}
              type="button"
              className={`preset-btn ${panelName === panel.label ? "is-active" : ""}`}
              onClick={() => handleSelectPreset(panel)}
            >
              {panel.label}
            </button>
          ))}
        </div>
      </header>

      <form onSubmit={handleFormSubmit} className="control-card">
        <div className="control-grid">
          <div className="field-group">
            <label htmlFor="genes-input">Genes candidatos (separados por coma)</label>
            <input
              id="genes-input"
              type="text"
              value={genesText}
              onChange={(e) => setGenesText(e.target.value)}
              placeholder="Ej. APP, MAPT, PSEN1, APOE, SNCA"
            />
          </div>

          <div className="field-group">
            <label htmlFor="threshold-range">
              Confianza mínima STRING: <strong>{Number(threshold).toFixed(2)}</strong>
            </label>
            <input
              id="threshold-range"
              type="range"
              min="0.40"
              max="0.95"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="control-footer">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={withAi}
              onChange={(e) => setWithAi(e.target.checked)}
            />
            Incluir síntesis funcional estructurada con Gemini
          </label>

          <button type="submit" className="primary-btn" disabled={status === "loading"}>
            {status === "loading" ? "Analizando topología..." : "Construir red neuronal"}
          </button>
        </div>
      </form>

      {status === "error" && (
        <div className="error-banner" role="alert">
          {errorMsg}
        </div>
      )}

      {result && (
        <>
          <section className="kpi-grid">
            <div className="kpi-card">
              <span>Panel activo</span>
              <strong>{result.panel_name}</strong>
            </div>
            <div className="kpi-card">
              <span>Proteínas conectadas</span>
              <strong>{result.summary.active_nodes} / {result.summary.total_seed_genes}</strong>
            </div>
            <div className="kpi-card">
              <span>Interacciones válidas</span>
              <strong>{result.summary.active_edges}</strong>
            </div>
            <div className="kpi-card highlight">
              <span>Hub principal</span>
              <strong>{result.summary.top_hub || "—"}</strong>
            </div>
          </section>

          <section className="workspace-grid">
            <div className="panel-card">
              <div className="card-header">
                <h2>Topología Sináptica (STRING)</h2>
                <button type="button" className="outline-btn" onClick={downloadCsv}>
                  Exportar CSV
                </button>
              </div>
              <PPINetworkGraph
                nodes={result.nodes}
                edges={result.edges}
                selectedGene={selectedGene}
                onSelectGene={setSelectedGene}
              />
            </div>

            <div className="panel-card">
              <div className="card-header">
                <h2>Inspector de Nodo &amp; Síntesis IA</h2>
              </div>

              {activeNode ? (
                <div className="node-inspector">
                  <div className="node-badge-row">
                    <span className="gene-pill">{activeNode.gene_symbol}</span>
                    <span>Grado: <strong>{activeNode.degree}</strong></span>
                    <span>Centralidad: <strong>{activeNode.betweenness}</strong></span>
                  </div>

                  <div className="ai-box">
                    <h4>Síntesis funcional (Gemini + Pydantic)</h4>
                    <p>
                      {activeNode.evidence_summary ||
                        "Activa la síntesis con Gemini o configura GEMINI_API_KEY para generar el resumen funcional."}
                    </p>
                  </div>

                  {activeNode.confidence_note && (
                    <div className="note-box">
                      <strong>Nota metodológica:</strong> {activeNode.confidence_note}
                    </div>
                  )}
                </div>
              ) : (
                <p>Selecciona un nodo en el grafo para ver su detalle.</p>
              )}

              <div className="ranking-table-wrap">
                <table className="ranking-table">
                  <thead>
                    <tr>
                      <th>Gen</th>
                      <th>Grado</th>
                      <th>Centralidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.nodes.map((node) => (
                      <tr
                        key={node.gene_symbol}
                        className={node.gene_symbol === selectedGene ? "selected-row" : ""}
                        onClick={() => setSelectedGene(node.gene_symbol)}
                      >
                        <td><strong>{node.gene_symbol}</strong></td>
                        <td>{node.degree}</td>
                        <td>{node.betweenness}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}