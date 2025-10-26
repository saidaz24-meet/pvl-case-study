// src/lib/mappers.ts
//
// Utility to normalize a "raw row" (from backend, CSV, etc.)
// into the Peptide shape used in the UI/store right now.
// This matches the simplified Peptide type you just defined
// in src/types/peptide.ts

import type { Peptide, ChameleonPrediction } from "@/types/peptide";

// ---------- helpers ----------

// Try to pull the first defined value from a list of candidate keys.
// Example: getAny(row, ["Entry", "Accession", "id"])
const getAny = (row: Record<string, any>, keys: string[], fallback?: any) => {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null) {
      return row[k];
    }
  }
  return fallback;
};

// Convert something to a number or undefined.
// If allowUndefined=false and it's not a clean number, return 0.
const toNum = (
  v: any,
  allowUndefined = true
): number | undefined => {
  if (v === null || v === undefined || v === "") {
    return allowUndefined ? undefined : 0;
  }
  const n = typeof v === "string" ? Number(v) : v;
  if (Number.isNaN(Number(n))) {
    return allowUndefined ? undefined : 0;
  }
  return Number(n);
};

// Interpret chameleon / SSW style prediction.
// Typical encodings are: 1 / -1, "1", "-1", "positive", "negative", etc.
const toChameleonPrediction = (v: any): ChameleonPrediction | undefined => {
  if (v === null || v === undefined || v === "") return undefined;
  const raw = String(v).toLowerCase().trim();

  // direct numeric
  if (raw === "1" || raw === "+1" || raw === "true" || raw === "yes" || raw === "positive") {
    return 1;
  }
  if (raw === "-1" || raw === "false" || raw === "no" || raw === "negative") {
    return -1;
  }

  // fallback numeric parse
  const n = Number(raw);
  if (!Number.isNaN(n) && (n === 1 || n === -1 || n === 0)) {
    return n as ChameleonPrediction;
  }

  return undefined;
};

// ---------- main mapper ----------
//
// mapBackendRowToPeptide()
// takes a generic row (like what you'd get after parsing CSV or from an API)
// and returns a Peptide object in the shape the UI expects.
//
export function mapBackendRowToPeptide(row: Record<string, any>): Peptide {
  // --- identity / metadata ---
  const idRaw = getAny(row, ["Entry", "Entry Name", "Accession", "ID", "id"]);
  const id = idRaw ? String(idRaw).trim() : "";

  const nameRaw = getAny(row, ["Gene Names", "Protein name", "Name", "name"]);
  const name = nameRaw !== undefined ? String(nameRaw) : undefined;

  const speciesRaw = getAny(row, ["Organism", "Species", "organism", "species"]);
  const species = speciesRaw !== undefined ? String(speciesRaw) : undefined;

  const notesRaw = getAny(row, ["Notes", "notes", "Comment", "Comments"]);
  const notes = notesRaw !== undefined ? String(notesRaw) : undefined;

  // --- sequence + length ---
  const seqRaw = getAny(row, ["Sequence", "sequence"], "");
  const sequence = seqRaw ? String(seqRaw).trim().toUpperCase() : "";

  // Use explicit Length column if present; otherwise fallback to sequence length
  const lengthRaw = getAny(row, ["Length", "length"]);
  const lengthFromCol = toNum(lengthRaw, true);
  const computedLength =
    typeof sequence === "string" && sequence.length > 0 ? sequence.length : 0;
  const length =
    lengthFromCol !== undefined && !Number.isNaN(lengthFromCol)
      ? (lengthFromCol as number)
      : computedLength;

  // --- basic biophysics ---
  const hydrophobicityVal = toNum(
    getAny(row, ["Hydrophobicity", "hydrophobicity"]),
    true
  );

  // hydrophobic moment (μH). In your dataset this often appears as
  // "Helix (Jpred) uH" or "Beta full length uH"
  const muHVal = toNum(
    getAny(row, ["Beta full length uH", "Full length uH", "uH", "muH", "Helix (Jpred) uH"]),
    true
  );

  const chargeVal = toNum(getAny(row, ["Charge", "charge"]), true);

  // --- fibril / helix-ish metric ---
  // This is what you map from "FF-helix score" / "FF-Helix %"
  const ffHelixPercentVal = toNum(
    getAny(row, ["FF-helix score", "FF-Helix %", "ffHelixPercent", "FF Helix %"]),
    true
  );

  // --- JPred columns ---
  // These match what you're mapping in ColumnMapper:
  // "Helix percentage (Jpred)" -> jpredHelixPct
  // "Helix score (Jpred)" -> jpredHelixScore
  const jpredHelixPctVal = toNum(
    getAny(row, ["Helix percentage (Jpred)", "JPred Helix %", "jpredHelixPct"]),
    true
  );

  const jpredHelixScoreVal = toNum(
    getAny(row, ["Helix score (Jpred)", "JPred Helix Score", "jpredHelixScore"]),
    true
  );

  // --- chameleon / SSW ---
  // For ChameleonPrediction we want the classification (-1 / 1)
  // e.g. "SSW prediction"
  const chamPred = toChameleonPrediction(
    getAny(row, ["SSW prediction", "Chameleon Prediction", "chameleonPrediction"])
  );

  // ---------- build final Peptide ----------
  const peptide: Peptide = {
    id,
    name,
    species,
    notes,

    sequence,
    length,

    hydrophobicity: hydrophobicityVal,
    muH: muHVal,
    charge: chargeVal,

    ffHelixPercent: ffHelixPercentVal,

    jpredHelixPct: jpredHelixPctVal,
    jpredHelixScore: jpredHelixScoreVal,

    chameleonPrediction: chamPred,
  };

  return peptide;
}
