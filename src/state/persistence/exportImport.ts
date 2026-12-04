// The export file and its import (design: Persistence, file 43). Export was
// built ahead of stage 7 at the author's request (AR2-X1) and Import with it
// (AR2-X2): the plan as the screens hold it, in the envelope
// `{ schemaVersion: 1, inputs, meta }`, named after the household and the
// local time, `retirement-plan-Alex-and-Sam-2026-11-25-1430.json`, so two
// exports never share a name.
// A plan may be exported unfinished, so import checks the plan's shape, not
// its completeness; the readiness check then lists anything still missing.
import { z } from 'zod';
import type { PlanDraft } from '../draft';

export const EXPORT_SCHEMA_VERSION = 1;

export interface ExportFile {
  name: string;
  text: string;
}

/** A spouse's name as it goes in a file name; none for an empty or default name ("Spouse 1"). */
function namePart(name: string | null | undefined): string | undefined {
  const trimmed = (name ?? '').trim();
  if (!trimmed || /^Spouse \d$/.test(trimmed)) return undefined;
  // Letters and digits in any language; anything else becomes a hyphen.
  const part = trimmed.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return part || undefined;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A downloaded file's name: the prefix, the names in the plan ("Alex-and-Sam",
 * or one name for one person) and the local date and time to the second. The
 * plan file and the audit workbook (`retirement-plan-audit`, `.xlsx`) use it.
 */
export function exportFileName(
  inputs: { spouses: readonly { name?: string | null | undefined }[] },
  now: Date,
  file: { prefix: string; extension: string } = { prefix: 'retirement-plan', extension: 'json' },
): string {
  const names = inputs.spouses.map((s) => namePart(s.name)).filter((n) => n !== undefined);
  const when =
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${[file.prefix, names.join('-and-'), when].filter(Boolean).join('-')}.${file.extension}`;
}

export function exportPlan(
  inputs: PlanDraft,
  meta: { appVersion: string; disclaimer: string; now: Date },
): ExportFile {
  const envelope = {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    inputs,
    meta: {
      exportedAt: meta.now.toISOString(),
      appVersion: meta.appVersion,
      disclaimer: meta.disclaimer,
    },
  };
  return {
    name: exportFileName(inputs, meta.now),
    text: `${JSON.stringify(envelope, null, 2)}\n`,
  };
}

const num = z.number().nullable();
const obj = z.object({}).passthrough();

/** The shape every screen relies on; values may still be empty (null). */
const draftShape = z
  .object({
    schemaVersion: z.literal(1),
    planStartYear: num,
    spouses: z.array(obj).min(1).max(2),
    accounts: z.array(
      z
        .object({
          id: z.string(),
          owner: z.union([z.literal(0), z.literal(1)]),
          type: z.enum(['rrsp', 'tfsa', 'lira', 'nonreg']),
        })
        .passthrough(),
    ),
    dbPensions: z.array(obj),
    ownedAssets: z.array(
      z
        .object({
          id: z.string(),
          kind: z.enum(['home', 'cottage', 'rental', 'vehicle', 'other']),
          owner: z.union([z.literal(0), z.literal(1), z.literal('joint')]),
        })
        .passthrough(),
    ),
    spending: z
      .object({
        mode: z.enum(['by_category', 'one_total']),
        categories: z.record(z.string(), obj),
        phases: z.tuple([obj, obj]),
      })
      .passthrough(),
    estate: obj,
    investing: z
      .object({ mix: z.record(z.string(), num), mixId: z.string(), shapeId: z.string() })
      .passthrough(),
    withdrawal: z.object({ strategyId: z.string(), bracketLevel: z.string() }).passthrough(),
  })
  .passthrough();

export type ImportResult = { ok: true; inputs: PlanDraft } | { ok: false; message: string };

/** Reads an export file's text; the message says why a file is refused. */
export function importPlan(text: string, fileName: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: `${fileName} is not a plan file: it could not be read as JSON.` };
  }
  const envelope = z
    .object({ schemaVersion: z.number(), inputs: z.unknown() })
    .passthrough()
    .safeParse(data);
  if (!envelope.success) {
    return { ok: false, message: `${fileName} is not a plan file exported from this app.` };
  }
  const version = envelope.data.schemaVersion;
  if (version > EXPORT_SCHEMA_VERSION) {
    return {
      ok: false,
      message: `${fileName} was saved by a newer version of the app (plan version ${version}); this app reads plan version ${EXPORT_SCHEMA_VERSION}. Open it in the newer app.`,
    };
  }
  // A plan saved before the Assets stage has no `ownedAssets`, or still has the
  // old home field; there is no migration before the production release (A7).
  const raw = envelope.data.inputs as {
    ownedAssets?: unknown;
    estate?: { homeValueToday?: unknown };
  };
  if (
    raw === null ||
    typeof raw !== 'object' ||
    !('ownedAssets' in raw) ||
    (raw.estate && typeof raw.estate === 'object' && 'homeValueToday' in raw.estate)
  ) {
    return {
      ok: false,
      message: `${fileName} was saved by an earlier pre-release version of the app and can't be loaded. Enter the plan again.`,
    };
  }
  const plan = draftShape.safeParse(envelope.data.inputs);
  if (!plan.success) {
    const where = plan.error.issues[0]?.path.join('.') ?? '';
    return {
      ok: false,
      message: `${fileName} could not be loaded: part of the plan is not in the expected form${where ? ` (${where})` : ''}.`,
    };
  }
  return { ok: true, inputs: plan.data as unknown as PlanDraft };
}
