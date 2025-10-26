// src/types/peptide.ts

// --- basic helper types ---

// Used for chameleon / SSW classification
// -1 = no / negative
//  0 = unknown / not sure
//  1 = yes / positive
export type ChameleonPrediction = -1 | 0 | 1;

// What the user selects in the Column Mapper:
// left side = internal canonical field
// right side = header name from the uploaded (or example) dataset
export type ColumnMapping = {
  entry?: string;                 // maps → Peptide.id
  sequence?: string;              // maps → Peptide.sequence
  length?: string;                // maps → Peptide.length
  hydrophobic_moment?: string;    // maps → Peptide.muH
  ff_helix_percent?: string;      // maps → Peptide.ffHelixPercent

  jpred_helix_percent?: string;   // maps → Peptide.jpredHelixPct
  jpred_helix_score?: string;     // maps → Peptide.jpredHelixScore

  hydrophobicity?: string;        // maps → Peptide.hydrophobicity
  charge?: string;                // maps → Peptide.charge

  chameleon_prediction?: string;  // maps → Peptide.chameleonPrediction

  species?: string;               // maps → Peptide.species
  name?: string;                  // maps → Peptide.name
  notes?: string;                 // maps → Peptide.notes
};

// Used for CSV preview in the store before mapping
export type ParsedCSVData = {
  headers: string[];
  rows: Record<string, any>[];
  fileName: string;
  rowCount: number;
};

// Top-level peptide object that the app stores in `datasetStore.peptides`
// and that the Results / Detail pages read from.
export type Peptide = {
  // --- identity / metadata ---
  id: string;                     // from "entry"
  name?: string;                  // optional "Gene Names"/etc
  species?: string;               // optional "Organism"/etc
  notes?: string;                 // optional free text

  // --- sequence info ---
  sequence: string;               // amino acid sequence (validated [ACDEFGHIKLMNPQRSTVWY]+)
  length: number;                 // peptide length (from sheet or fallback = sequence.length)

  // --- basic biophysics ---
  hydrophobicity?: number;        // numeric "Hydrophobicity" column (or auto)
  muH?: number;                   // hydrophobic moment (μH / "Beta full length uH")
  charge?: number;                // net charge

  // --- fibril / helix-ish metrics ---
  ffHelixPercent?: number;        // "FF-helix score" / "FF-Helix %"

  // --- JPred secondary structure info ---
  jpredHelixPct?: number;         // "Helix percentage (Jpred)"
  jpredHelixScore?: number;       // "Helix score (Jpred)"

  // --- chameleon / switch prediction (Tango / SSW) ---
  chameleonPrediction?: ChameleonPrediction; // usually -1 or 1 (from "SSW prediction")

  // You can add more optional properties later (sswScore, psipred curves, etc.)
  // without breaking current demo.
};

// High-level dataset stats (for KPI cards, etc.)
export type DatasetStats = {
  totalPeptides: number;
  chameleonPositivePercent: number;
  meanHydrophobicity: number;
  meanCharge: number;
  meanFFHelixPercent: number;
  meanLength: number;

  jpredAvailable?: number;
  ffHelixAvailable?: number;
  chameleonAvailable?: number;
};

// (Optional) dataset-level metadata from backend flags if/when you wire backend
export type DatasetMetadata = {
  use_jpred?: boolean;
  jpred_rows?: number;
  use_tango?: boolean;
  ssw_rows?: number;
  valid_seq_rows?: number;
};
