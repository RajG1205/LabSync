import type { RecommendResult } from "./schema";

/**
 * Deterministic, keyword-based stand-in for the Groq call, used only when
 * GROQ_API_KEY isn't configured. Results are always labelled
 * source: "keyword-fallback" and must never be presented as AI analysis.
 */
const CATEGORY_KEYWORDS: { category: string; keywords: string[]; why: string }[] = [
  {
    category: "SEM",
    keywords: ["surface", "morphology", "fracture", "particle", "coating", "nanoparticle"],
    why: "Best for high-resolution surface imaging and morphology.",
  },
  {
    category: "TEM",
    keywords: ["atomic", "lattice", "nanostructure", "crystal defect"],
    why: "Needed for atomic-scale imaging and internal nanostructure.",
  },
  {
    category: "AFM",
    keywords: ["topography", "roughness", "nanomechanical", "thin film"],
    why: "Maps surface topography and mechanical properties at the nanoscale.",
  },
  {
    category: "XRD",
    keywords: ["crystalline", "phase", "crystallite", "residual stress", "perovskite"],
    why: "Identifies crystalline phases and structure.",
  },
  {
    category: "FTIR",
    keywords: ["functional group", "polymer", "infrared", "chemical bond"],
    why: "Identifies functional groups and chemical composition.",
  },
  {
    category: "HPLC",
    keywords: ["purity", "separation", "quantify", "organic compound", "pharma"],
    why: "Separates and quantifies organic compounds.",
  },
  {
    category: "PCR",
    keywords: ["gene", "dna", "genotyping", "pathogen", "expression"],
    why: "Amplifies and quantifies DNA/RNA targets.",
  },
  {
    category: "UTM",
    keywords: ["tensile", "compression", "flexural", "mechanical strength"],
    why: "Measures mechanical strength under load.",
  },
  {
    category: "CNC",
    keywords: ["machining", "milling", "metal prototype", "fixture"],
    why: "Precision machining for metal prototypes and fixtures.",
  },
  {
    category: "3D Printer",
    keywords: ["3d print", "prototype", "resin", "additive"],
    why: "Rapid prototyping of functional or visual parts.",
  },
  {
    category: "Laser Cutter",
    keywords: ["laser cut", "engrav", "acrylic"],
    why: "Cutting and engraving flat stock material.",
  },
  {
    category: "Spectrometer",
    keywords: ["absorbance", "raman", "spectroscopy", "band gap", "molecular fingerprint"],
    why: "Optical spectroscopy for composition and molecular structure.",
  },
  {
    category: "GC-MS",
    keywords: ["volatile", "trace analysis", "forensic", "environmental testing"],
    why: "Identifies and quantifies volatile compounds.",
  },
  {
    category: "Optical Microscope",
    keywords: ["grain structure", "metallograph", "brightfield"],
    why: "Visual inspection of microstructure at moderate magnification.",
  },
  {
    category: "Nanoindenter",
    keywords: ["hardness", "elastic modulus", "scratch"],
    why: "Measures hardness and elastic modulus at the nanoscale.",
  },
  {
    category: "DSC",
    keywords: ["thermal", "melting", "glass transition", "crystallisation", "crystallization"],
    why: "Characterises thermal transitions and stability.",
  },
];

export function keywordRecommend(goal: string): RecommendResult {
  const lower = goal.toLowerCase();
  const scored = CATEGORY_KEYWORDS.map((c) => ({
    ...c,
    hits: c.keywords.filter((k) => lower.includes(k)).length,
  })).filter((c) => c.hits > 0);

  const chosen = (scored.length > 0 ? scored : CATEGORY_KEYWORDS.slice(0, 3)).slice(0, 5);
  return {
    source: "keyword-fallback",
    summary:
      scored.length > 0
        ? "Keyword-based suggestions, not an AI analysis: these techniques match terms found in your description."
        : "Keyword-based suggestions, not an AI analysis: no specific terms matched, so these are commonly useful starting techniques.",
    recommendations: chosen.map((c, i) => ({
      category: c.category,
      why: c.why,
      priority: i === 0 ? "essential" : i < 3 ? "supporting" : "optional",
    })),
    sample_prep: [
      "Clean and label your sample before your session.",
      "Note any hazards or special handling requirements in the booking form.",
      "Bring any prior characterisation data that may speed up analysis.",
    ],
  };
}
