// The GIS and OAS deferral warning (design: Warnings, GS5): when a spouse's OAS
// starts after 65 and the plan pays them GIS once it starts, the plan is run
// again with that spouse's OAS at 65. The warning fires when their OAS, GIS
// and GAINS over the plan, in today's dollars, is higher in that run.
import type { Config } from '../config/load';
import { BENEFIT_REFERENCE_AGE } from '../constants';
import type { Jurisdiction } from '../jurisdiction/types';
import { runPath } from '../project/runPath';
import { variants } from '../simulate/variants';
import type { NormalizedInputs, Owner, YearRow } from '../types';
import { makeDeflator } from '../units';
import type { Finding } from './definitions';

const OWNERS: Owner[] = [0, 1];

/** One spouse's OAS + GIS + GAINS over the plan, in today's dollars. */
function benefitsToday(rows: YearRow[], o: Owner, cfg: Config, startYear: number): number {
  const deflator = makeDeflator(cfg);
  return rows.reduce((t, r) => {
    const sp = r.spouse[o];
    return t + (sp.oasNom + sp.gisNom + sp.gainsNom) / deflator(r.year - startYear);
  }, 0);
}

/** The findings, one per spouse whose deferral gives up OAS, GIS and GAINS. */
export function gisDeferralFindings(
  rows: YearRow[],
  inputs: NormalizedInputs,
  cfg: Config,
  jurisdiction: Jurisdiction,
): Finding[] {
  const out: Finding[] = [];
  const startYear = rows[0]?.year ?? inputs.planStartYear;
  for (const o of OWNERS) {
    const s = inputs.spouses[o];
    if (!s.present || s.oasStartAge <= BENEFIT_REFERENCE_AGE) continue;
    // GIS in the first year OAS is paid.
    const first = rows.find((r) => r.spouse[o].oasNom > 0);
    if (!first || first.spouse[o].gisNom <= 0) continue;
    const at65: NormalizedInputs = {
      ...inputs,
      spouses: inputs.spouses.map((sp, i) =>
        i === o ? { ...sp, oasStartAge: BENEFIT_REFERENCE_AGE } : sp,
      ) as NormalizedInputs['spouses'],
    };
    const rerun = runPath(at65, cfg, jurisdiction, variants(at65).user, 'full').rows;
    const gain = benefitsToday(rerun, o, cfg, startYear) - benefitsToday(rows, o, cfg, startYear);
    if (gain <= 0) continue;
    const from = s.birthYear + BENEFIT_REFERENCE_AGE;
    const to = s.birthYear + Math.ceil(s.oasStartAge) - 1;
    const years = rows
      .filter((r) => r.year >= from && r.year <= to && r.spouse[o].alive)
      .map((r) => r.year);
    out.push({
      code: 'gis_lost_to_oas_deferral',
      about: o,
      years,
      measure: gain,
      facts: { oasStartAge: s.oasStartAge },
    });
  }
  return out;
}
