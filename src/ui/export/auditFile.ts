// The audit workbook file (A17): gathers the run's inputs, rules and result,
// builds the sheets and writes the .xlsx bytes. The download happens in the
// browser; nothing leaves the computer.
import { rebaseConfig } from '../../engine/config/load';
import type { PlanInputs, Result } from '../../engine/types';
import { normalizeInputs } from '../../engine/units';
import { exportFileName } from '../../state/persistence/exportImport';
import { STRATEGIES } from '../content/explanations';
import { defaultsByKey, planConfig } from '../config';
import { ruleValue } from '../rules';
import { auditSheets, type AuditSource } from './auditWorkbook';
import { writeXlsx } from './xlsx';

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function auditSource(
  inputs: PlanInputs,
  result: Result,
  names: [string] | [string, string],
  meta: { appVersion: string; now: Date },
): AuditSource {
  const overrides = inputs.ruleOverrides ?? {};
  const cfg = rebaseConfig(planConfig(overrides), inputs.planStartYear);
  const rules: AuditSource['rules'] = {};
  for (const [key, d] of Object.entries(defaultsByKey())) {
    const o = overrides[key];
    rules[key] = { ...d, value: o ? o.value : d.value, overridden: o !== undefined };
  }
  return {
    result,
    inputs,
    normalized: normalizeInputs(inputs, cfg),
    names,
    strategyTitle: STRATEGIES[inputs.withdrawal.strategyId].title,
    inflation: Number(ruleValue('market.inflation', overrides)),
    rules,
    cfg,
    appVersion: meta.appVersion,
    now: meta.now,
  };
}

/** The file to download: its name and bytes. */
export function auditFile(
  inputs: PlanInputs,
  result: Result,
  names: [string] | [string, string],
  meta: { appVersion: string; now: Date },
): { name: string; bytes: Uint8Array<ArrayBuffer> } {
  return {
    // Named like the plan file, so downloads never overwrite one another.
    name: exportFileName(inputs, meta.now, { prefix: 'retirement-plan-audit', extension: 'xlsx' }),
    bytes: writeXlsx(auditSheets(auditSource(inputs, result, names, meta))),
  };
}
