// "Check the numbers" (A17): downloads the audit workbook for the current
// results. Built in the browser; nothing is sent anywhere.
import { useState } from 'react';
import type { Result } from '../../engine/types';
import { usePlan } from '../../state/react';
import { readyToRun } from '../../state/readiness';
import { useSpouseName } from '../common';
import { bundledConfig } from '../config';
import { auditFile, XLSX_TYPE } from '../export/auditFile';

export function AuditDownload({ result }: { result: Result }) {
  const inputs = usePlan((s) => s.inputs);
  const both: [string, string] = [useSpouseName(0), useSpouseName(1)];
  // One person's columns for a one-person plan (Stage S).
  const names: [string] | [string, string] = inputs.spouses.length === 1 ? [both[0]] : both;
  const [failed, setFailed] = useState(false);
  const download = () => {
    const r = readyToRun(inputs, bundledConfig());
    if (!r.ready) return;
    try {
      const file = auditFile(r.inputs, result, names, {
        appVersion: __APP_VERSION__,
        now: new Date(),
      });
      const url = URL.createObjectURL(new Blob([file.bytes], { type: XLSX_TYPE }));
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  return (
    <section className="card" aria-label="Check the numbers">
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h2 className="card-title">Check the numbers</h2>
          <p className="card-sub">
            A spreadsheet to check yourself or hand to an advisor. Its “Start here” page has the
            plan, the results and which years to compare. The rest has every year: the money in,
            where it went, each account’s balance and the tax, with formulas that add them up again,
            the rules used and how the engine works out a year. The charts and tables above are its
            “Today dollars” and “Account bars” sheets.
          </p>
        </div>
        <button type="button" className="btn" onClick={download}>
          Download the audit workbook (.xlsx)
        </button>
      </div>
      {failed && (
        <p className="note" role="alert">
          The workbook didn’t come together. Your results on this page are fine.
        </p>
      )}
    </section>
  );
}
