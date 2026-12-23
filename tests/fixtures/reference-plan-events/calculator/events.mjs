// normalizeEvents (design: "Future plans (EV)", Engine; the Stage EV data contracts' CashEvent):
// the plan's cash events in nominal dollars, sorted by year, then futureEvents list order.
// Written from the design only; no engine code was read. Notes: ../NOTES.md [Exx].
//
//   money_in { amountNom, recipient, taxable }    inheritance in cash, extra money in
//   cost     { amountNom, assetId? }              extra cost (a renovation's cost comes from the
//                                                 asset events, assets.mjs, so its property's
//                                                 state decides whether it happens)
//   premium  { amountNom, policyId }              fixed dollars (EV9)
//   payout   { amountNom, recipient }             fixed dollars, in the insured's death year
import { resolveWhen } from './assets.mjs';

// Occurrence years of an event: its first year, then every `everyYears` up to `until`
// inclusive; an event whose first year is after `until` happens once ("Plan inputs") [E08].
function occurrences(ev, inputs) {
  const first = resolveWhen(ev.when, inputs);
  if (first === undefined) return [];
  if (!ev.repeat) return [first];
  const until = resolveWhen(ev.repeat.until, inputs);
  if (until === undefined || first > until) return [first];
  const out = [];
  for (let y = first; y <= until; y += ev.repeat.everyYears) out.push(y);
  return out;
}

// deathYear: the plan's death year of each spouse (birth year + life expectancy target).
export function normalizeEvents(inputs, inflation, deathYear) {
  const start = inputs.planStartYear;
  const end = Math.max(...deathYear);
  const f = (y) => Math.pow(1 + inflation, y - start);
  const sp = inputs.spouses;
  const older =
    sp[0].birthYear < sp[1].birthYear ||
    (sp[0].birthYear === sp[1].birthYear && (sp[0].birthMonth ?? 1) <= (sp[1].birthMonth ?? 1))
      ? 0
      : 1;
  const firstDead = deathYear[0] <= deathYear[1] ? 0 : 1;
  const firstDeathYear = Math.min(...deathYear);
  const secondDeathYear = end;
  const out = [];
  const list = inputs.futureEvents ?? [];
  if (list.length > 20) throw new Error('at most MAX_FUTURE_EVENTS (20) events');
  const ageOf = (i, y) => y - sp[i].birthYear;
  list.forEach((ev, listIndex) => {
    const base = { eventId: ev.id, listIndex };
    const inPlan = (y) => y >= start && y <= end; // later years: a notice, no effect [E10]
    switch (ev.kind) {
      case 'renovation':
        return; // assets.mjs
      case 'inheritance_cash':
        for (const y of occurrences(ev, inputs).filter(inPlan))
          out.push({
            ...base,
            year: y,
            kind: 'money_in',
            amountNom: ev.amountToday * f(y),
            recipient: ev.recipient,
            taxable: false,
          });
        return;
      case 'extra_money_in': {
        const ys = occurrences(ev, inputs);
        const grows = !ev.repeat || ev.growsWithInflation !== false;
        for (const y of ys.filter(inPlan))
          out.push({
            ...base,
            year: y,
            kind: 'money_in',
            amountNom: ev.amountToday * f(grows ? y : ys[0]),
            recipient: ev.recipient,
            taxable: !!ev.taxable,
          });
        return;
      }
      case 'extra_cost':
        for (const y of occurrences(ev, inputs).filter(inPlan))
          out.push({
            ...base,
            year: y,
            kind: 'cost',
            amountNom: ev.amountToday * f(y),
            assetId: ev.assetId,
          });
        return;
      case 'life_insurance': {
        // Premiums ("Engine"): while the insured is alive and in the years before the one in
        // which the insured (the older spouse on a joint policy) reaches the end age; joint
        // first death: while both are alive; second death: while either is [E11].
        const endAge = ev.endAge ?? Infinity;
        const endAgeOf = typeof ev.insured === 'number' ? ev.insured : older;
        const lastPremiumYear =
          ev.insured === 'joint_first'
            ? firstDeathYear
            : ev.insured === 'joint_second'
              ? secondDeathYear
              : deathYear[ev.insured];
        for (let y = start; y <= lastPremiumYear; y++) {
          if (ageOf(endAgeOf, y) >= endAge) break;
          out.push({
            ...base,
            year: y,
            kind: 'premium',
            amountNom: ev.premiumYear,
            policyId: ev.id,
          });
        }
        // The payout: in the insured's death year (first death for joint first, second for
        // joint second), if still in force: a death in the year the insured reaches the end
        // age doesn't pay. With a survivor it is that spouse's cash; else a beneficiary (EV10).
        let year;
        let recipient;
        if (ev.insured === 'joint_first') {
          year = firstDeathYear;
          recipient = firstDeathYear < secondDeathYear ? 1 - firstDead : 'beneficiary';
        } else if (ev.insured === 'joint_second') {
          year = secondDeathYear;
          recipient = 'beneficiary';
        } else {
          const i = ev.insured;
          year = deathYear[i];
          recipient = deathYear[1 - i] > deathYear[i] ? 1 - i : 'beneficiary';
        }
        if (ageOf(endAgeOf, year) < endAge)
          out.push({ ...base, year, kind: 'payout', amountNom: ev.amount, recipient });
        return;
      }
      default:
        throw new Error(`unknown event kind ${ev.kind}`);
    }
  });
  out.sort((a, b) => a.year - b.year || a.listIndex - b.listIndex);
  return out;
}
