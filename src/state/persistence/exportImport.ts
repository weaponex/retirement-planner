// The export file and its import (design: Persistence, file 43). Export was
// built ahead of stage 7 at the author's request (AR2-X1) and Import with it
// (AR2-X2). From Stage SC the file holds every scenario,
// `{ schemaVersion, scenarios, openScenarioId, meta }` (SC7): version 4 since
// Stage HC (HC8); a version 2 or 3 file reads unchanged, lifted to 4 in memory, and
// a version 1 file, `{ schemaVersion: 1, inputs, meta }`, opens as one scenario. Named after the household and the
// local time, `retirement-plan-Alex-and-Sam-2026-11-25-1430.json`, so two
// exports never share a name.
// A plan may be exported unfinished, so import checks the plan's shape, not
// its completeness; the readiness check then lists anything still missing.
import { z } from 'zod';
import { withDbPensionIds } from '../defaults';
import type { PlanDraft } from '../draft';
import { singleScenario, type PlanFile } from '../scenarios';
import { planFileProblem } from './planFileSchema';
import { draftSchema, isPreRelease } from './planSchema';

export const EXPORT_SCHEMA_VERSION = 4;
/** The first file version that holds every scenario (SC7). */
const FIRST_SCENARIO_VERSION = 2;

export interface ExportFile {
  name: string;
  text: string;
  /** Why the file fails the plan file check; it is written anyway. */
  problem?: string;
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

/**
 * The export file for a plan: every scenario (SC7), with `meta.savedAt` and
 * `meta.lastExportedAt` set to `now`. Export is never refused: when the file
 * fails the check, it is still written and `problem` says why.
 */
export function exportPlan(
  file: PlanFile,
  meta: { appVersion: string; disclaimer: string; now: Date },
): ExportFile {
  const when = meta.now.toISOString();
  const out: PlanFile = {
    ...file,
    meta: {
      ...file.meta,
      savedAt: when,
      lastExportedAt: when,
      appVersion: meta.appVersion,
      disclaimer: meta.disclaimer,
    },
  };
  const open = file.scenarios.find((x) => x.id === file.openScenarioId) ?? file.scenarios[0]!;
  const problem = planFileProblem(out);
  return {
    name: exportFileName(open.inputs, meta.now),
    text: `${JSON.stringify(out, null, 2)}\n`,
    ...(problem !== undefined && { problem }),
  };
}

export type ImportResult = { ok: true; file: PlanFile } | { ok: false; message: string };

/** Every scenario's DB pensions get ids (plans saved before SC6 have none). */
export function withIds(file: PlanFile): PlanFile {
  return {
    ...file,
    scenarios: file.scenarios.map((x) => ({ ...x, inputs: withDbPensionIds(x.inputs) })),
  };
}

/** Reads an export file's text; the message says why a file is refused. */
export function importPlan(text: string, fileName: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: `${fileName} is not a plan file: it could not be read as JSON.` };
  }
  const envelope = z.object({ schemaVersion: z.number() }).passthrough().safeParse(data);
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
  if (version >= FIRST_SCENARIO_VERSION) {
    // Versions 2 and 3 differ only in their number: every later field is optional (EV19, HC8).
    const lifted = { ...(data as object), schemaVersion: EXPORT_SCHEMA_VERSION };
    const problem = planFileProblem(lifted);
    if (problem !== undefined) {
      return { ok: false, message: `${fileName} could not be loaded: ${problem}.` };
    }
    return { ok: true, file: withIds(lifted as PlanFile) };
  }
  if (!('inputs' in envelope.data)) {
    return { ok: false, message: `${fileName} is not a plan file exported from this app.` };
  }
  // Version 1: one plan. A plan saved before the Assets stage has no
  // `ownedAssets`, or still has the old home field; there is no migration
  // before the production release (A7).
  if (isPreRelease(envelope.data.inputs)) {
    return {
      ok: false,
      message: `${fileName} was saved by an earlier pre-release version of the app and can't be loaded. Enter the plan again.`,
    };
  }
  const plan = draftSchema.safeParse(envelope.data.inputs);
  if (!plan.success) {
    const where = plan.error.issues[0]?.path.join('.') ?? '';
    return {
      ok: false,
      message: `${fileName} could not be loaded: part of the plan is not in the expected form${where ? ` (${where})` : ''}.`,
    };
  }
  // Plans saved before SC6 have no DB pension ids.
  return { ok: true, file: singleScenario(withDbPensionIds(plan.data as unknown as PlanDraft)) };
}
