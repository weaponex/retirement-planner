// The one check on a plan file, version 3 since Stage EV (EV19; design: Saved scenarios, part 1):
// 1 to 3 scenarios, unique ids, valid names, the open scenario present, each
// draft in shape, and the shared fields equal. Import, start-up, autosave and
// Export all use it, so a file autosave writes always loads again. Range and
// readiness rules stay in each scenario's readiness check. Kept apart so
// `scenarios.ts` and `planSchema.ts` never import each other.
import { z } from 'zod';
import type { PlanDraft } from '../draft';
import { fieldLabel } from '../labels';
import {
  MAX_SCENARIOS,
  SCENARIO_IDS,
  sharedDifferences,
  validName,
  type PlanFile,
} from '../scenarios';
import { draftSchema } from './planSchema';

/** A shared path as the message names it. */
function sharedLabel(path: string, draft: PlanDraft): string {
  if (path === 'spouses.length') return 'One person or two';
  if (path === 'planStartYear') return 'The plan’s start year';
  if (path === 'ruleOverrides') return 'Settings';
  return fieldLabel(path, draft);
}

export const planFileSchema = z
  .object({
    schemaVersion: z.literal(3),
    scenarios: z
      .array(
        z.object({
          id: z.enum(SCENARIO_IDS),
          name: z.string(),
          inputs: draftSchema,
        }),
      )
      .min(1)
      .max(MAX_SCENARIOS),
    openScenarioId: z.enum(SCENARIO_IDS),
    meta: z
      .object({
        savedAt: z.string().optional(),
        appVersion: z.string().optional(),
        disclaimer: z.string().optional(),
        lastExportedAt: z.string().optional(),
      })
      .passthrough(),
  })
  .superRefine((file, ctx) => {
    const ids = file.scenarios.map((s) => s.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'two scenarios have the same id' });
    }
    file.scenarios.forEach((s, i) => {
      // A plan with no scenario yet has one scenario with an empty name (SC17).
      if (s.name === '' && file.scenarios.length === 1) return;
      const others = file.scenarios.filter((_, j) => j !== i).map((o) => o.name);
      const v = validName(s.name, others);
      if (!v.ok || v.name !== s.name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `the scenario name “${s.name}” can’t be used: ${v.ok ? 'it has spaces at an end' : v.reason.toLowerCase().replace(/\.$/, '')}`,
        });
      }
    });
    if (!ids.includes(file.openScenarioId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'the open scenario is missing' });
    }
    const [first, ...rest] = file.scenarios;
    if (!first) return;
    const differ = new Set<string>();
    for (const s of rest) {
      for (const p of sharedDifferences(first.inputs as PlanDraft, s.inputs as PlanDraft)) {
        differ.add(p);
      }
    }
    if (differ.size > 0) {
      const names = [...differ].map((p) => sharedLabel(p, first.inputs as PlanDraft));
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `these must be the same in every scenario but differ: ${names.join('; ')}`,
      });
    }
  });

/** Checks a plan file; returns why it fails, or undefined when it passes. */
export function planFileProblem(file: unknown): string | undefined {
  const r = planFileSchema.safeParse(file);
  if (r.success) return undefined;
  const issue = r.error.issues[0]!;
  if (issue.code === z.ZodIssueCode.custom) return issue.message;
  const where = issue.path.join('.');
  return `part of the plan is not in the expected form${where ? ` (${where})` : ''}`;
}

/** The checked file, typed. */
export function asPlanFile(file: unknown): PlanFile | undefined {
  return planFileSchema.safeParse(file).success ? (file as PlanFile) : undefined;
}
