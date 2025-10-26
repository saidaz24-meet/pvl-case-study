import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertTriangle, Info } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

import { useDatasetStore } from '@/stores/datasetStore';
import { ColumnMapping, Peptide, ChameleonPrediction } from '@/types/peptide';
import { toast } from 'react-hot-toast';

interface ColumnMapperProps {
  headers: string[];
  onMappingComplete: () => void;
  presetMapping?: ColumnMapping | null;
  isExampleDataset?: boolean;
}

// IMPORTANT: these keys must match both:
// 1. the keys in ColumnMapping / Peptide expectations
// 2. the keys in EXAMPLE_MAPPING
const requiredFields = [
  {
    key: 'entry',
    label: 'ID/Accession',
    description: 'Unique identifier for the peptide',
    required: true,
  },
  {
    key: 'sequence',
    label: 'Sequence',
    description: 'Amino acid sequence',
    required: true,
  },
];

const optionalFields = [
  {
    key: 'length',
    label: 'Length',
    description: 'Sequence length (auto-calculated if not provided)',
  },
  {
    key: 'hydrophobic_moment',
    label: 'Hydrophobic Moment (μH)',
    description: 'Amphipathic / hydrophobic moment',
  },
  {
    key: 'ff_helix_percent',
    label: 'FF-Helix %',
    description: 'Predicted fibril-forming helix % / tendency',
  },
  {
    key: 'jpred_helix_percent',
    label: 'JPred Helix %',
    description: 'Percent helix predicted by JPred / secondary structure predictor',
  },
  {
    key: 'jpred_helix_score',
    label: 'JPred Helix Score',
    description: 'Confidence score for helix prediction',
  },
  {
    key: 'species',
    label: 'Species',
    description: 'Source organism / strain',
  },
  {
    key: 'hydrophobicity',
    label: 'Hydrophobicity',
    description: 'Hydrophobicity value (auto-calculated if not provided)',
  },
  {
    key: 'charge',
    label: 'Charge',
    description: 'Net charge at physiological pH (auto-calculated if not provided)',
  },
  {
    key: 'chameleon_prediction',
    label: 'Chameleon Prediction',
    description:
      'Chameleon / SSW classification (usually -1 / 1 from Tango-derived logic)',
  },
  {
    key: 'name',
    label: 'Name',
    description: 'Peptide / gene name or description',
  },
  {
    key: 'notes',
    label: 'Notes',
    description: 'Additional information / comments',
  },
];

// sentinel value so we never pass "" to Radix Select (Radix doesn't like truly empty)
const NONE = '__NONE__';

export function ColumnMapper({ headers, onMappingComplete, presetMapping, isExampleDataset = false }: ColumnMapperProps) {
  const navigate = useNavigate();

  // pull EVERYTHING from the store in one destructure so we don't redeclare
  const {
    rawData,              // { headers, rows, ... } from preview
    columnMapping,        // mapping stored globally (e.g. EXAMPLE_MAPPING)
    setColumnMapping,     // setter to update global mapping
    setPeptides,          // setter to commit normalized Peptide[]
    setLoading,      
    isUsingExampleMapping,     // loading flag for UI
  } = useDatasetStore();

  // local UI state of the mapping dropdown selection
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [isProcessing, setIsProcessing] = useState(false);

  // clean headers for Select options
const cleanHeaders = useMemo(
  () =>
    (headers ?? [])
      .map((h) => (h ?? '').toString().trim())
      .filter((h) => h.length > 0),
  [headers]
);

// tiny helper
const shallowEqual = (a: Record<string, any> | undefined, b: Record<string, any> | undefined) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  if (ak.length !== bk.length) return false;
  for (const k of ak) if (a[k] !== b[k]) return false;
  return true;
};
  // ------------------------------------------------------------------
  // INIT EFFECT
  //
  // If we already injected EXAMPLE_MAPPING into the store via
  // setColumnMapping(EXAMPLE_MAPPING) in Upload.tsx,
  // then columnMapping should be non-empty.
  // In that case, we trust that mapping directly and SKIP the heuristic.
  //
  // If columnMapping is empty (user uploaded their own file),
  // fall back to the "best guess" heuristic.
  // ------------------------------------------------------------------
// Replace the useEffect in ColumnMapper.tsx with this fixed version:

// Alternative simpler fix for ColumnMapper.tsx useEffect
// This doesn't rely on a flag, just checks if mapping has the specific 
// values from EXAMPLE_MAPPING

useEffect(() => {
  console.log("[DEBUG] ========= ColumnMapper Init ==========");
  console.log("[DEBUG] isExampleDataset prop:", isExampleDataset);
  console.log("[DEBUG] presetMapping prop:", presetMapping);

  // 1. If parent gave us a presetMapping (like EXAMPLE_MAPPING),
  // use it once and stop. This is the MIT demo path.
  if (presetMapping && Object.keys(presetMapping).length > 0) {
    console.log("[DEBUG] ✓ Using presetMapping from Upload");
    setMapping((prev) => {
      if (shallowEqual(prev as any, presetMapping as any)) return prev;
      return presetMapping as any;
    });
    return;
  }

  // 2. If no presetMapping, try whatever is in the store (user editing across steps)
  if (columnMapping && Object.keys(columnMapping).length > 0) {
    console.log("[DEBUG] ✓ Using mapping from store");
    setMapping((prev) => {
      if (shallowEqual(prev as any, columnMapping as any)) return prev;
      return columnMapping as any;
    });
    return;
  }

  // 3. Fall back to heuristic guess for completely new uploads
  console.log("[DEBUG] No preset mapping found, using heuristic guess");
  const auto: ColumnMapping = {};
  cleanHeaders.forEach((h) => {
    const s = h.toLowerCase();

    if (s.includes('id') || s.includes('accession') || s.includes('entry')) {
      auto.entry = h;
    } else if (s.includes('sequence') || s.includes('seq')) {
      auto.sequence = h;
    } else if (s.includes('hydrophobic')) {
      if (s.includes('moment') || s.includes('μh') || s.includes('muh')) {
        auto.hydrophobic_moment = h;
      } else {
        auto.hydrophobicity = h;
      }
    } else if (s.includes('charge')) {
      auto.charge = h;
    } else if (
      s.includes('chameleon') ||
      s.includes('switch') ||
      s.includes('ssw')
    ) {
      auto.chameleon_prediction = h;
    } else if (s.includes('length') || s.includes('len')) {
      auto.length = h;
    } else if (s.includes('helix') && (s.includes('ff') || s.includes('fold'))) {
      auto.ff_helix_percent = h;
    } else if (s.includes('jpred') && s.includes('helix')) {
      if (!auto.jpred_helix_percent) {
        auto.jpred_helix_percent = h;
      } else if (!auto.jpred_helix_score) {
        auto.jpred_helix_score = h;
      }
    } else if (s.includes('species') || s.includes('organism')) {
      auto.species = h;
    } else if (
      s.includes('name') ||
      s.includes('protein') ||
      s.includes('gene')
    ) {
      auto.name = h;
    } else if (s.includes('note') || s.includes('comment')) {
      auto.notes = h;
    }
  });

  setMapping((prev) => (shallowEqual(prev as any, auto as any) ? prev : auto));
}, [presetMapping, columnMapping, cleanHeaders]);


  // ------------------------------------------------------------------
  // UPDATE MAPPING WHEN USER CHANGES A DROPDOWN
  // also mirror it into global store so we stay synced
  // ------------------------------------------------------------------
  const handleMappingChange = (field: string, headerOrNone: string) => {
    const nextValue =
      headerOrNone === NONE ? undefined : (headerOrNone || undefined);

    setMapping((prev) => {
      const updated = { ...prev, [field]: nextValue };
      setColumnMapping(updated); // keep store in sync as user edits
      return updated;
    });
  };

  // ------------------------------------------------------------------
  // VALIDATE + NORMALIZE
  //
  // This turns the preview rows (rawData.rows) into final Peptide[]
  // with canonical keys the rest of the app understands.
  // Then we push them to the store and go to /results.
  // ------------------------------------------------------------------
  const validateAndProcess = async () => {
    if (!rawData || !Array.isArray(rawData.rows)) {
      toast.error('No raw data available');
      return;
    }

    // make sure required fields are mapped
    const missingRequired = requiredFields.filter(
      (f) => !mapping[f.key as keyof ColumnMapping]
    );
    if (missingRequired.length) {
      toast.error(
        `Missing required fields: ${missingRequired
          .map((f) => f.label)
          .join(', ')}`
      );
      return;
    }

    setIsProcessing(true);
    setLoading(true);

    try {
      const rows = rawData.rows as Record<string, any>[];
      const peptides: Peptide[] = [];

      rows.forEach((row) => {
        // convenience picker
        const pick = (key: keyof ColumnMapping) => {
          const headerName = mapping[key];
          return headerName ? row[headerName] : undefined;
        };

        // required
        const entryRaw = pick('entry');
        const seqRaw = pick('sequence');

        const entry = entryRaw ? String(entryRaw).trim() : '';
        const sequence = seqRaw
          ? String(seqRaw).trim().toUpperCase()
          : '';

        // sanity for sequence: skip rows with invalid sequence
        if (
          !entry ||
          !sequence ||
          !/^[ACDEFGHIKLMNPQRSTVWY]+$/.test(sequence)
        ) {
          return;
        }

        // optional numeric-ish fields
        const lengthRaw = pick('length');
        const muHRaw = pick('hydrophobic_moment');
        const ffHelixRaw = pick('ff_helix_percent');
        const jpredPctRaw = pick('jpred_helix_percent');
        const jpredScoreRaw = pick('jpred_helix_score');
        const hydroRaw = pick('hydrophobicity');
        const chargeRaw = pick('charge');
        const chamRaw = pick('chameleon_prediction');

        // optional text/meta
        const speciesRaw = pick('species');
        const nameRaw = pick('name');
        const notesRaw = pick('notes');

        // coerce
        const lengthVal =
          lengthRaw !== undefined &&
          lengthRaw !== null &&
          lengthRaw !== '' &&
          !Number.isNaN(Number(lengthRaw))
            ? Number(lengthRaw)
            : sequence.length;

        const muHVal =
          muHRaw !== undefined &&
          muHRaw !== null &&
          muHRaw !== '' &&
          !Number.isNaN(Number(muHRaw))
            ? Number(muHRaw)
            : undefined;

        const ffHelixVal =
          ffHelixRaw !== undefined &&
          ffHelixRaw !== null &&
          ffHelixRaw !== '' &&
          !Number.isNaN(Number(ffHelixRaw))
            ? Number(ffHelixRaw)
            : undefined;

        const jpredPctVal =
          jpredPctRaw !== undefined &&
          jpredPctRaw !== null &&
          jpredPctRaw !== '' &&
          !Number.isNaN(Number(jpredPctRaw))
            ? Number(jpredPctRaw)
            : undefined;

        const jpredScoreVal =
          jpredScoreRaw !== undefined &&
          jpredScoreRaw !== null &&
          jpredScoreRaw !== '' &&
          !Number.isNaN(Number(jpredScoreRaw))
            ? Number(jpredScoreRaw)
            : undefined;

        const hydroVal =
          hydroRaw !== undefined &&
          hydroRaw !== null &&
          hydroRaw !== '' &&
          !Number.isNaN(Number(hydroRaw))
            ? Number(hydroRaw)
            : undefined;

        const chargeVal =
          chargeRaw !== undefined &&
          chargeRaw !== null &&
          chargeRaw !== '' &&
          !Number.isNaN(Number(chargeRaw))
            ? Number(chargeRaw)
            : undefined;

        // chameleon / SSW prediction (often -1 or 1)
        let chameleonPrediction: ChameleonPrediction = 0;
        if (chamRaw !== undefined && chamRaw !== null && chamRaw !== '') {
          const rawStr = String(chamRaw).toLowerCase().trim();
          if (
            rawStr === '1' ||
            rawStr === 'true' ||
            rawStr === 'yes' ||
            rawStr === 'positive'
          ) {
            chameleonPrediction = 1;
          } else if (
            rawStr === '-1' ||
            rawStr === 'false' ||
            rawStr === 'no' ||
            rawStr === 'negative'
          ) {
            chameleonPrediction = -1;
          } else if (!Number.isNaN(Number(rawStr))) {
            // fallback: numeric like "1" or "-1"
            const n = Number(rawStr);
            if (n === 1 || n === -1 || n === 0) {
              chameleonPrediction = n as ChameleonPrediction;
            }
          }
        }

        // Build normalized peptide row
        const peptide: Peptide = {
          id: entry,
          sequence,
          length: lengthVal,
          muH: muHVal,
          ffHelixPercent: ffHelixVal,
          jpredHelixPct: jpredPctVal,
          jpredHelixScore: jpredScoreVal,
          hydrophobicity: hydroVal,
          charge: chargeVal,
          chameleonPrediction,
          species: speciesRaw ? String(speciesRaw) : undefined,
          name: nameRaw ? String(nameRaw) : undefined,
          notes: notesRaw ? String(notesRaw) : undefined,
        };

        peptides.push(peptide);
      });

      if (!peptides.length) {
        toast.error('Could not process any rows from the preview.');
        setIsProcessing(false);
        setLoading(false);
        return;
      }

      // persist the user-approved mapping globally
      setColumnMapping(mapping);

      // store normalized rows globally
      setPeptides(peptides);

      // let parent know mapping is complete
      onMappingComplete?.();

      setIsProcessing(false);
      setLoading(false);

      // go to results view
      navigate('/results');
    } catch (err: any) {
      toast.error(`Processing failed: ${err.message || 'Unknown error'}`);
      setIsProcessing(false);
      setLoading(false);
    }
  };

  // Available options for each <Select>. We include a "None" sentinel first.
  const availableHeaders = [NONE, ...cleanHeaders];

  // We want to prevent the user from picking the same CSV column twice
  // (except if it's already assigned to this same field).
  const used = new Set(
    Object.values(mapping).filter(
      (v): v is string => typeof v === 'string' && v.length > 0
    )
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Map your CSV columns to the required peptide properties. If you loaded
          the example dataset, fields are already pre-selected.
        </AlertDescription>
      </Alert>

      {/* REQUIRED FIELDS */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" />
            Required Fields
          </CardTitle>
          <CardDescription>
            These fields are mandatory for processing your dataset
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {requiredFields.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key} className="text-sm font-medium">
                {f.label}
                <Badge
                  variant="destructive"
                  className="ml-2 text-xs"
                >
                  Required
                </Badge>
              </Label>

              <Select
                value={
                  (mapping as any)[f.key]
                    ? (mapping as any)[f.key]
                    : NONE
                }
                onValueChange={(v) => handleMappingChange(f.key, v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select column..." />
                </SelectTrigger>
                <SelectContent>
                  {availableHeaders.map((h) => (
                    <SelectItem
                      key={h}
                      value={h}
                      disabled={
                        h !== NONE &&
                        used.has(h) &&
                        (mapping as any)[f.key] !== h
                      }
                    >
                      {h === NONE ? 'None' : h}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <p className="text-xs text-muted-foreground">
                {f.description}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* OPTIONAL FIELDS */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
            Optional Fields
          </CardTitle>
          <CardDescription>
            Additional fields to enhance your analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          {optionalFields.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key} className="text-sm font-medium">
                {f.label}
                <Badge variant="outline" className="ml-2 text-xs">
                  Optional
                </Badge>
              </Label>

              <Select
                value={
                  (mapping as any)[f.key]
                    ? (mapping as any)[f.key]
                    : NONE
                }
                onValueChange={(v) => handleMappingChange(f.key, v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select column..." />
                </SelectTrigger>
                <SelectContent>
                  {availableHeaders.map((h) => (
                    <SelectItem
                      key={h}
                      value={h}
                      disabled={
                        h !== NONE &&
                        used.has(h) &&
                        (mapping as any)[f.key] !== h
                      }
                    >
                      {h === NONE ? 'None' : h}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <p className="text-xs text-muted-foreground">
                {f.description}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => window.history.back()}
          disabled={isProcessing}
        >
          Back to Preview
        </Button>

        <Button
          onClick={validateAndProcess}
          disabled={
            isProcessing ||
            requiredFields.some((f) => !(mapping as any)[f.key])
          }
          className="min-w-[140px]"
        >
          {isProcessing ? 'Processing...' : 'Process Data'}
        </Button>
      </div>
    </motion.div>
  );
}
