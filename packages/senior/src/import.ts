import { z } from "zod";
import {
  AggregatedDemandRowSchema,
  LearnerSchema,
  type AggregatedDemandRow,
  type Learner,
} from "./schemas";

export type RowError = {
  row: number; // 1-based data row number (excluding header)
  line: number; // 1-based line number in the original input
  field?: string;
  message: string;
  raw?: Record<string, string>;
};

export type ImportResult<T> = {
  rows: T[];
  errors: RowError[];
};

function parseCsv(input: string): { headers: string[]; records: Array<{ line: number; values: Record<string, string> }> } {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let inQuotes = false;

  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(current);
        current = "";
      } else if (ch === "\n") {
        row.push(current);
        rows.push(row);
        row = [];
        current = "";
      } else {
        current += ch;
      }
    }
  }
  if (inQuotes) {
    // Unterminated quote - treat remaining as value.
    inQuotes = false;
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  const nonEmpty = rows
    .map((values, idx) => ({ line: idx + 1, values }))
    .filter((r) => r.values.some((v) => v.trim() !== ""));
  if (nonEmpty.length === 0) return { headers: [], records: [] };

  const headerRow = nonEmpty[0];
  const headers = headerRow.values.map((h) => h.trim());
  const records = nonEmpty.slice(1).map((r) => {
    const record: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      const key = headers[i] ?? `column_${i + 1}`;
      record[key] = (r.values[i] ?? "").trim();
    }
    return { line: r.line, values: record };
  });
  return { headers, records };
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[\s_-]+/g, "");
}

function pick(record: Record<string, string>, aliases: string[]): string | undefined {
  const normalizedAliases = new Set(aliases.map(normalizeKey));
  for (const [key, value] of Object.entries(record)) {
    if (normalizedAliases.has(normalizeKey(key))) return value;
  }
  return undefined;
}

function zodIssuesToRowErrors(
  row: number,
  line: number,
  error: z.ZodError,
  raw: Record<string, string>,
): RowError[] {
  return error.issues.map((issue) => ({
    row,
    line,
    field: issue.path.join(".") || undefined,
    message: issue.message,
    raw,
  }));
}

const LearnerCsvRowSchema = z.object({
  admissionNo: z.string().min(1, "admissionNo is required"),
  stream: z.string().min(1, "stream is required"),
  pathway: z.string().min(1, "pathway is required"),
  elective1: z.string().min(1, "elective1 is required"),
  elective2: z.string().min(1, "elective2 is required"),
  elective3: z.string().min(1, "elective3 is required"),
  name: z.string().min(1).optional(),
});

export function importLearnersFromCsv(input: string): ImportResult<Learner> {
  const { headers, records } = parseCsv(input);
  const errors: RowError[] = [];
  const rows: Learner[] = [];
  if (headers.length === 0) return { rows, errors };

  records.forEach((record, index) => {
    const rowNum = index + 1;
    const raw = record.values;
    const candidate = {
      admissionNo: pick(raw, ["admissionNo", "admission_no", "admission", "adm"]),
      stream: pick(raw, ["stream"]),
      pathway: pick(raw, ["pathway"]),
      elective1: pick(raw, ["elective1", "e1", "elective_1"]),
      elective2: pick(raw, ["elective2", "e2", "elective_2"]),
      elective3: pick(raw, ["elective3", "e3", "elective_3"]),
      name: pick(raw, ["name"]),
    };

    const parsed = LearnerCsvRowSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push(...zodIssuesToRowErrors(rowNum, record.line, parsed.error, raw));
      return;
    }

    const learner: Learner = {
      admissionNo: parsed.data.admissionNo,
      stream: parsed.data.stream,
      pathway: parsed.data.pathway,
      electiveChoices: [parsed.data.elective1, parsed.data.elective2, parsed.data.elective3],
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
    };

    const validated = LearnerSchema.safeParse(learner);
    if (!validated.success) {
      errors.push(...zodIssuesToRowErrors(rowNum, record.line, validated.error, raw));
      return;
    }
    rows.push(validated.data);
  });

  return { rows, errors };
}

const AggregatedCsvRowSchema = z.object({
  stream: z.string().min(1, "stream is required"),
  pathway: z.string().min(1, "pathway is required"),
  e1: z.string().min(1, "e1 is required"),
  e2: z.string().min(1, "e2 is required"),
  e3: z.string().min(1, "e3 is required"),
  count: z.coerce.number().int().positive("count must be a positive integer"),
});

export function importAggregatedDemandFromCsv(
  input: string,
): ImportResult<AggregatedDemandRow> {
  const { headers, records } = parseCsv(input);
  const errors: RowError[] = [];
  const rows: AggregatedDemandRow[] = [];
  if (headers.length === 0) return { rows, errors };

  records.forEach((record, index) => {
    const rowNum = index + 1;
    const raw = record.values;
    const candidate = {
      stream: pick(raw, ["stream"]),
      pathway: pick(raw, ["pathway"]),
      e1: pick(raw, ["e1", "elective1", "elective_1"]),
      e2: pick(raw, ["e2", "elective2", "elective_2"]),
      e3: pick(raw, ["e3", "elective3", "elective_3"]),
      count: pick(raw, ["count", "n", "learners"]),
    };

    const parsed = AggregatedCsvRowSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push(...zodIssuesToRowErrors(rowNum, record.line, parsed.error, raw));
      return;
    }

    const row: AggregatedDemandRow = {
      stream: parsed.data.stream,
      pathway: parsed.data.pathway,
      elective1: parsed.data.e1,
      elective2: parsed.data.e2,
      elective3: parsed.data.e3,
      count: parsed.data.count,
    };

    const validated = AggregatedDemandRowSchema.safeParse(row);
    if (!validated.success) {
      errors.push(...zodIssuesToRowErrors(rowNum, record.line, validated.error, raw));
      return;
    }
    rows.push(validated.data);
  });

  return { rows, errors };
}

export function expandAggregatedDemand(
  rows: AggregatedDemandRow[],
  options?: { admissionPrefix?: string },
): Learner[] {
  const prefix = options?.admissionPrefix ?? "AGG";
  const learners: Learner[] = [];
  let seq = 1;
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      learners.push({
        admissionNo: `${prefix}-${String(seq).padStart(4, "0")}`,
        stream: row.stream,
        pathway: row.pathway,
        electiveChoices: [row.elective1, row.elective2, row.elective3],
      });
      seq++;
    }
  }
  return learners;
}
