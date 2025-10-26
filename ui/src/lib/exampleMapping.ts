export const EXAMPLE_MAPPING = {
  //
  // REQUIRED
  //
  entry: "Entry Name",        // unique peptide identifier / ID for the row
  sequence: "Sequence",       // amino acid sequence

  //
  // OPTIONAL (but we WANT to prefill them)
  //
  length: "Length",                              // peptide length (# residues)

  // Hydrophobic moment / amphipathic moment.
  // From your sheet I see things like "Beta full length uH" and also plain "μH".
  // Pick the one you actually want to surface in the UI for μH.
  hydrophobic_moment: "Helix (Jpred) uH",

  // Fibril-forming helix tendency. In your UI this shows up under "FF-Helix %".
  ff_helix_percent: "FF-helix score",

  // JPred predicted helix %. In the mapper this is "JPred Helix %".
  jpred_helix_percent: "Helix percentage (Jpred)",

  // JPred helix confidence score. In the mapper this is "JPred Helix Score".
  jpred_helix_score: "Helix score (Jpred)",

  // Bulk hydrophobicity per peptide. 
  hydrophobicity: "Hydrophobicity",

  // Net charge at physiological-ish pH.
  charge: "Charge",

  // Chameleon / Secondary structure switch signal.
  // You showed a column like "FF-Secondary structure switch score".
  // That is what your UI labels "Chameleon Prediction".
  chameleon_prediction: "SSW prediction",

  // Source organism / strain (what the mapper labels "Species").
  species: "Organism",

  // Gene / peptide name (what the mapper labels "Name").
  name: "Gene Names",

  // Free text / misc notes if you have a column for it.
  // If your dataset doesn't actually have "Notes", delete this line.
  notes: "Notes",
} as const;
export type ExampleMapping = typeof EXAMPLE_MAPPING;