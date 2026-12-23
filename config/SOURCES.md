# Config sources

The complete list of config keys. `npm run config:check` fails unless it matches
`src/engine/config/keys.ts` exactly. The Config contract in `docs/designs/retirement-planner.md`
lists the same keys and is kept in step by hand.

Tax and benefit rules (`federal.json`, `ontario.json`) are fetched twice, independently, and
compared. Market returns and inflation (`market.json`) and the FP Canada life-expectancy tables
(`planning.life_expectancy.*`) are fetched once and spot-checked by the admin. See
`docs/admin-config-guide.md`. Each value comes from the page listed here, from the place
described. Author decisions, including the market yields (O30), are not fetched.

**Status of this list (2026-11-17):**

- Every URL below except those marked **TO CHOOSE** was opened and checked to exist on
  2026-11-17, and the named section was found, except rows whose note says "verify": there the
  page exists but the exact place still needs finding. Values were not read or recorded.
- Ontario 2026 amounts come from the CRA payroll formulas (T4127, January 2026 edition) and the
  2026 payroll forms (TD1ON, TD1ON-WS), because the 2026 Ontario tax forms (ON428) are not
  published until early 2027. The 2025 worksheets (5000-D1, Worksheet ON428) are listed only for
  dividend rates that no 2026 document gives; check the 2026 editions when they appear.
- **Revised 2026-11-18:** 16 rows that pointed at pages without the value were moved to pages that
  show it (checked on 2026-11-18, values not recorded). OAS and CPP amounts now come from the
  ESDC quarterly table for January to March 2026, since the OAS payments page only shows the
  current quarter. Ontario probate was later read from e-Laws in a browser (2026-11-24) and validated by the author.
- **Validated 2026-11-26:** the last 22 unvalidated entries (the eight `federal.payroll.*` keys,
  `federal.cpp.average_at_65`, `federal.oas.residence.from_age`, the FP Canada returns and inflation,
  the foreign withholding rate, the XIC and XBB yields, both life-expectancy tables and
  `warnings.nudge_steps`) were re-read against these sources on 2026-11-26 and validated by
  weaponex. All 86 entries are now validated. The author then set `federal.oas.base_at_65` to the
  October–December 2026 amount ($762.50, was the January–March $742.31) and validated it.
- **Validated 2026-12-15 (What if, WI9):** the five stress-test entries (`planning.stress.lower_return`,
  `.market_fall`, `.inflation`, `.extra_years` and `.spending_increase`) were validated by weaponex.
  All 119 entries are now validated.
- **Validated 2026-12-13 (Stage G):** the sixteen new GIS and GAINS entries (`federal.gis.*` and
  `ontario.gains.*`) were validated by weaponex. All 114 entries are now validated.
- **Validated 2026-12-05 (Stage R):** the five new entries (`planning.random.volatility`,
  `planning.random.correlation`, `planning.mortality.cpm2014.male`, `.female` and
  `planning.mortality.cpm_b`) were validated by weaponex. All 96 entries are now validated.
- **Validated 2026-12-05 (Stage C):** the five new entries (`federal.medical.threshold`,
  `federal.medical.income_rate`, `ontario.medical.threshold`, `ontario.medical.income_rate`,
  `ontario.ltc.basic_copayment`) were validated by weaponex. All 91 entries are now validated.
- **Revised 2026-11-19 (SR-2):** six asset classes matching FP Canada's published classes
  (`cad_equity`, `us_equity`, `intl_equity`, `em_equity`, `bonds`, `cash`) replace the
  three-class list and the 60/30/10 global blend. Removed: `market.global_equity.components.*`,
  `market.<class>.fee` (fees are now named levels, `planning.fee_levels`),
  `planning.global_equity_weights`, `planning.stock_split.cad_share` and
  `planning.comparison_bracket_target`. The six
  `market.<class>.yield` values are author decisions (O30, 2026-11-19): set and validated by
  the author, not fetched or refreshed. Their factsheets are listed as references only; cash's
  yield equals `market.cash.geometric_return`.
- **Decided 2026-11-18:**
  - Version 1 uses fixed returns, so there are no volatility or correlation keys (O22 withdrawn).
  - Market values are fetched once and spot-checked by the admin; only the federal and Ontario
    rules are fetched twice and compared.
  - Each class has one cash yield; its income type is fixed by the design (Canadian stocks:
    eligible dividends; U.S., international and emerging-market stocks: foreign dividends;
    bonds and cash: interest). (Revised 2026-11-19, O30: the yields are author decisions; see
    above.)
  - The Ontario LIF minimum and the LIRA conversion deadline have no keys of their own: FSRA
    policy L200-303 applies the federal RRIF minimum, and a LIRA is an RRSP, so the engine uses
    `federal.rrif.min_factor` and `federal.rrif.latest_conversion_age`.
  - fsrao.ca refuses automated fetch tools (HTTP 403) but serves `curl -sSL -A "Mozilla/5.0"`.
  - FP Canada's web pages (for example `fpcanada.ca/standards`) return 404, but the guidelines
    PDF linked in the rows below loaded on 2026-11-18. If it moves, the same PDF is published at
    https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf.
- The federal basic personal amount phases down for high incomes; the design models one amount.
  Flagged for the stage 1 tax work.

## Federal (CRA, Service Canada, Justice Laws)

| Key | Unit | Source URL | Where on the page |
|---|---|---|---|
| `federal.tax.brackets` | none | https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html | Federal rate for 2026 (table) |
| `federal.credits.basic` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Basic personal amount rows (note: amount phases down at high income) |
| `federal.credits.basic_min` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Basic personal amount (minimum), for net income at or above the start of the 33% bracket |
| `federal.credits.age.amount` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Age amount |
| `federal.credits.age.min_age` | age | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1/td1-26e.pdf | Form TD1 2026, line 3 "Age amount": "65 or older on December 31, 2026" |
| `federal.credits.age.reduction_threshold` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Net income threshold for age amount |
| `federal.credits.age.reduction_rate` | rate | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1-ws/td1-ws-26e.pdf | Form TD1-WS 2026, section "Line 3 of Form TD1 – Age amount", line 5 "Applicable rate" |
| `federal.credits.employment.amount` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Amounts relating to non-refundable tax credits, row "Canada employment amount (maximum)", 2026 column |
| `federal.credits.pension.amount` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html | Maximum pension income amount |
| `federal.credits.pension.min_age_rrif` | age | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html | Eligible pension income: age 65 or older at end of year |
| `federal.capital_gains.inclusion_rate` | rate | https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html | Guide T4037, Capital Gains 2025, Chapter 5 "Inclusion rate" (verify: the Definitions entry says "for 2024"; confirm the rate for 2025 and later) |
| `federal.dividend.eligible.gross_up` | rate | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf | Federal Worksheet 5000-D1 (2025), "Lines 12000 and 12010", line 12 "Applicable rate" for eligible dividends (138% means a 38% gross-up). Check the 2026 edition when published |
| `federal.dividend.eligible.credit_rate` | rate | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf | Federal Worksheet 5000-D1 (2025), "Line 40425 – Federal dividend tax credit", rate applied to amount C (line 12000 minus line 12010). Check the 2026 edition when published |
| `federal.oas.base_at_65` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | "Maximum payments and income thresholds - October to December 2026", row "I am age 65 to 74", maximum monthly amount. Changed 2026-11-26 by the author from the January–March 2026 amount ($742.31, ESDC quarterly report) |
| `federal.oas.residence.min_years` | years | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/eligibility.html | Lived in Canada at least 10 years since age 18 |
| `federal.oas.residence.full_years` | years | https://laws-lois.justice.gc.ca/eng/acts/O-9/section-3.html | Old Age Security Act s. 3(1)(c)(iii): aggregate residence after age 18 for a full pension |
| `federal.oas.deferral.per_month` | rate | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/when-start.html | Increase per month of delay |
| `federal.oas.deferral.max_months` | count | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/when-start.html | Maximum months of delay (to age 70) |
| `federal.oas.increase_age` | age | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | Age 75 and over |
| `federal.oas.increase_rate` | rate | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | Age 75 and over increase (%) |
| `federal.oas.recovery.threshold` | CAD_per_year | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html | Minimum income threshold for 2026 |
| `federal.oas.recovery.rate` | rate | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html | Repayment rate (15%) |
| `federal.gis.max.single` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | Section "Maximum payments and income thresholds - October to December 2026", table "Guaranteed Income Supplement (65+ years old)", row "I am single, widowed or divorced": up to $1,138.90. Same in Table 5 of the October-December 2026 quarterly report (https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-october-december.html); footnote 5: the maximum includes the top-up. |
| `federal.gis.max.both_oas` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | Same table, row "I have a spouse/common-law partner who receives a full OAS pension": up to $685.56. Same in Table 5 of the quarterly report. |
| `federal.gis.max.spouse_no_oas` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html | Same table, row "I have a spouse/common-law partner who does not receive an OAS pension or Allowance": up to $1,138.90. Same in Table 5 of the quarterly report. |
| `federal.gis.topup_cutoff.single` | CAD_per_year | https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-october-december.html | Table 5 "OAS amounts - October to December 2026", GIS row for a single person, column "Annual income level cut-off for top-ups": $10,496. Checked 2026-12-13 against Ontario's official GAINS rate tables for October to December 2026 (data.ontario.ca, which list GIS at each income): the design's formula with these values is within $1.63 a month in every row. |
| `federal.gis.topup_cutoff.both_oas` | CAD_per_year | https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-october-december.html | Table 5, GIS row for a spouse of a pensioner who receives an OAS pension, column "Annual income level cut-off for top-ups": $8,800 (combined income). |
| `federal.gis.topup_cutoff.spouse_no_oas` | CAD_per_year | https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-october-december.html | Table 5, GIS row for a spouse who does not receive an OAS pension or Allowance, column "Annual income level cut-off for top-ups": $20,992 (combined income). |
| `federal.gis.reduction_rate` | rate | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-3.html | Old Age Security Act s. 12(2): "minus one dollar for each full two dollars of the pensioner's monthly base income". Read in a browser 2026-12-13 (Act current to 2026-11-29). Checked 2026-12-13 against Ontario's official GAINS rate tables for October to December 2026 (data.ontario.ca, which list GIS at each income): the design's formula with these values is within $1.63 a month in every row. |
| `federal.gis.topup.reduction_rate` | rate | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-3.html | Old Age Security Act s. 12.1(1) and (2), formula "A x B - C/4": the top-up falls by a quarter of monthly income above the exemption. |
| `federal.gis.topup.exemption.single` | CAD_per_year | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-3.html | Old Age Security Act s. 12.1(1)(a) of C: "1/12 of the pensioner's income for the base calendar year in excess of $2,000". |
| `federal.gis.topup.exemption.couple` | CAD_per_year | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-3.html | Old Age Security Act s. 12.1(1)(b) and 12.1(2) of C: "1/24 of the aggregate of the income ... in excess of $4,000". |
| `federal.gis.employment_exemption.first` | CAD_per_year | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-1.html | Old Age Security Act s. 2, "income", para. (b.1)(i): "the lesser of $5,000 and the combined amount" of employment and self-employment income. Also Table 5 footnote 6 of the quarterly report: "the first $5,000 of employment or self-employment income". |
| `federal.gis.employment_exemption.next_rate` | rate | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-1.html | Old Age Security Act s. 2, "income", para. (b.1)(ii): "half of the amount by which the combined amount exceeds $5,000". Table 5 footnote 6: "50% of employment or self-employment income between $5,000 and $15,000". |
| `federal.gis.employment_exemption.next_cap` | CAD_per_year | https://laws-lois.justice.gc.ca/eng/acts/O-9/page-1.html | Old Age Security Act s. 2, "income", para. (b.1)(ii): "the lesser of $5,000 and half of the amount by which the combined amount exceeds $5,000". |
| `federal.cpp.start.earliest` | age | https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html | Earliest start age |
| `federal.cpp.start.latest` | age | https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html | Latest start age |
| `federal.cpp.adjust.early_per_month` | rate | https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html | Decrease per month before 65 |
| `federal.cpp.adjust.late_per_month` | rate | https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html | Increase per month after 65 (0.7%) |
| `federal.cpp.max_at_65` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html | Retirement pension at 65: maximum monthly payment amount (2026) |
| `federal.cpp.survivor.pct_65_plus` | rate | https://laws-lois.justice.gc.ca/eng/acts/C-8/section-58.html | Survivor 65 or older: 60% of contributor retirement pension |
| `federal.cpp.survivor.flat_under_65` | CAD_per_month | https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-january-march.html | Table 1 (January 2026), row "Survivor's pension – younger than 65", flat-rate portion |
| `federal.cpp.survivor.pct_under_65` | rate | https://laws-lois.justice.gc.ca/eng/acts/C-8/section-58.html | Survivor under 65: 37.5% of contributor retirement pension |
| `federal.cpp.survivor.own_pension_offset` | rate | https://laws-lois.justice.gc.ca/eng/acts/C-8/section-58.html | s. 58(2)(a)(i)(B)(I) and 58(2)(c)(i)(A): a survivor who also receives a retirement pension loses the lesser of 40% of the survivor's portion and 40% of their own pension, the latter without the early or late start adjustment (s. 46(3) to (6)) |
| `federal.cpp.survivor.max_combined` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html | Table "Canada Pension Plan pensions and benefits - Monthly and maximum payment amounts", row "Combined survivor's and retirement pension (at age 65)" (the cpp-survivor-pension page instead says the limit is the maximum retirement pension; the design caps at this key: author decision, 2026-11-19, FR-M11) |
| `federal.rrif.latest_conversion_age` | age | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/rrsp-options-when-you-turn-71/options-your-rrsps.html | "In the year you turn 71 years old, you have to choose one of the following options" |
| `federal.tfsa.annual_limit` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Tax-free savings account (TFSA) annual limit |
| `federal.split.max_share` | rate | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html | Allocate up to 50% |
| `federal.split.min_age_rrif` | age | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html | Eligible pension income (65 or older) vs less than 65 |
| `federal.rrif.min_factor` | rate | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html | Chart of prescribed factors (age 71 and over); formula 1/(90-age) below 71 |
| `federal.rrif.min_factor_base_age` | age | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html | Chart of prescribed factors: for ages under 71, the factor is "1 divided by (90 minus the age)"; this key holds the 90 (FR-M4) |
| `federal.payroll.cpp.ympe` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html | Maximum annual pensionable earnings (YMPE), 2026 |
| `federal.payroll.cpp.basic_exemption` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html | Basic exemption amount, 2026 |
| `federal.payroll.cpp.rate` | rate | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html | Employee contribution rate, 2026 |
| `federal.payroll.cpp.base_rate` | rate | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp.html | Base contribution rate (the rest of the rate is the first additional contribution, deducted on line 22215) |
| `federal.payroll.cpp2.ceiling` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html | Additional maximum pensionable earnings (YAMPE), 2026 |
| `federal.payroll.cpp2.rate` | rate | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html | CPP2 employee rate, 2026 |
| `federal.payroll.ei.max_insurable` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html | Maximum annual insurable earnings, 2026 (outside Quebec) |
| `federal.payroll.ei.rate` | rate | https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html | Employee premium rate, 2026 (outside Quebec) |
| `federal.cpp.average_at_65` | CAD_per_month | https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-benefit/amount.html | Average CPP pension at 65 (July 2026); the default CPP estimate (AR-H2) |
| `federal.oas.residence.from_age` | age | https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/eligibility.html | Residence counts from age 18 |
| `federal.medical.threshold` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Table "Amounts relating to non-refundable tax credits", row "Medical expense tax credit (3% of net income ceiling)", 2026 column. Fetched twice on 2026-12-04, both $2,890 |
| `federal.medical.income_rate` | rate | https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html | Same row's label: "3% of net income ceiling" |

## Ontario (CRA, Ontario, FSRA)

| Key | Unit | Source URL | Where on the page |
|---|---|---|---|
| `ontario.tax.brackets` | none | https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html | Ontario rate: 2026 (table). Indexing per threshold: compare with Table 8.1 of the previous year's T4127 |
| `ontario.credits.basic` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html | Table 8.2 "Other rates and amounts for 2026", row ON, "Basic amount" |
| `ontario.credits.age.amount` | CAD_per_year | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1on/td1on-26e.pdf | Form TD1ON 2026, line 2 "Age amount": amount to enter |
| `ontario.credits.age.reduction_threshold` | CAD_per_year | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1on/td1on-26e.pdf | Form TD1ON 2026, line 2 "Age amount": net income limit for the full amount |
| `ontario.credits.age.reduction_rate` | rate | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1on-ws/td1on-ws-26e.pdf | Form TD1ON-WS 2026, section "Line 2 of Form TD1ON – Age amount", line 5 "Applicable rate" |
| `ontario.credits.pension.amount` | CAD_per_year | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/td1on/td1on-26e.pdf | Form TD1ON 2026, line 3 "Pension income amount": maximum |
| `ontario.dividend.eligible.credit_rate` | rate | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5006-d/5006-d-25e.pdf | Worksheet ON428 (2025), "Line 61520 – Ontario dividend tax credit", rate applied to amount C (line 12000 minus line 12010). Check the 2026 edition when published |
| `ontario.tax_reduction.basic` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html | Table 8.2 "Other rates and amounts for 2026", row ON, column "S2" |
| `ontario.probate.threshold` | CAD | https://www.ontario.ca/laws/statute/98e34 | Estate Administration Tax Act, 1998, s. 2: value below which no tax is payable. Read in a browser on 2026-11-24 (the page needs JavaScript); validated by weaponex |
| `ontario.probate.rate` | rate | https://www.ontario.ca/laws/statute/98e34 | Estate Administration Tax Act, 1998, s. 2: tax per $1,000 (or part) above $50,000, stored as a rate. Read in a browser on 2026-11-24; validated by weaponex |
| `ontario.lif.unlock_share` | rate | https://www.fsrao.ca/media/8326/download | FSRA policy L200-303 "Schedule 1.1 Life Income Funds (New LIFs)", page 5, "The 50% Unlocking Withdrawal or Transfer" (Schedule 1.1 s. 8(2.1)). Fetch with curl (see the status notes) |
| `ontario.surtax.thresholds` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html | Table 8.2 "Other rates and amounts for 2026", row ON, column "T4 to V1" |
| `ontario.surtax.rates` | rate | https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html | Table 8.2 "Other rates and amounts for 2026", row ON, column "V1 rate" |
| `ontario.health_premium.schedule` | CAD_per_year | https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html | Chapter 4, Step 5, Ontario Health Premium (factor V2) |
| `ontario.lif.max_factor` | rate | https://www.fsrao.ca/industry/pensions/regulatory-framework/guidance-pensions/life-income-fund-lif-and-locked-retirement-income-fund-lrif-maximum-annual-income-payment-amount-table | "Appendix A: maximum annual income payment amount table for an Ontario LIF or LRIF": percentage by age (ages 41 to 90). The table holds for any year while the CANSIM V122487 rate stays at or below 6.00%. Fetch with curl (see the status notes) |
| `ontario.medical.threshold` | CAD_per_year | https://budget.ontario.ca/2026/fallstatement/provisions.html | "Summary of 2026 Indexed Amounts for Ontario Non-Refundable Tax Credits", "Medical Expense Credit". Fetched twice on 2026-12-04, both $2,940. Check the 2026 ON428 when published |
| `ontario.medical.income_rate` | rate | https://budget.ontario.ca/2026/fallstatement/provisions.html | "Ontario Non-Refundable Tax Credits" > "Medical Expense Credit": "3 per cent of the individual's net income" |
| `ontario.ltc.basic_copayment` | CAD_per_month | https://www.ontario.ca/page/paying-long-term-care | Table "Long-term care home maximum co-payment fees (effective July 1, 2026)", row "Long-stay basic", "Monthly rate". Read in a browser on 2026-12-04 (automated fetch returns 403); a web search gave the same $2,129.17. Ontario sets it each July 1 |
| `ontario.ohip.min_days_present` | count | https://www.ontario.ca/laws/regulation/900552 | R.R.O. 1990, Reg. 552, s. 1.5 (1), paragraph 3: at least 153 days in Ontario in any 12-month period, with exceptions in ss. 1.6 to 1.14. Shown on the Winters away form (EV22); no calculation uses it. Read in a browser on 2026-12-23 (automated fetch returns 403); https://www.ontario.ca/page/ohip-coverage-while-outside-canada gives the same 153 days. Validated by the author 2026-12-23 |
| `ontario.gains.max` | CAD_per_month | https://www.ontario.ca/page/guaranteed-annual-income-system-payments-seniors | Section "Payments": "up to $92 per month through GAINS for the 2026 benefit year, which runs from July 1, 2026 to June 30, 2027". Read in a browser 2026-12-13 (automated fetch returns 403); the page states no indexing. Page updated July 2, 2026. The official rate tables give the same maximum for ages 65 to 74 and 75 and over. |
| `ontario.gains.cutoff.single` | CAD_per_year | https://www.ontario.ca/page/guaranteed-annual-income-system-payments-seniors | Section "Eligibility": "annual private income of up to $4,416 if you are a single senior". The rate table "For ages 65 to 74 - Single pensioner" (October 1, 2026) falls by $0.50 a month for each $24 of yearly income, reaching 0 at this income. |
| `ontario.gains.cutoff.couple` | CAD_per_year | https://www.ontario.ca/page/guaranteed-annual-income-system-payments-seniors | Section "Eligibility": "up to $8,832 if you are a senior couple". For a spouse whose partner gets no OAS, the rate table "Married, one pensioner" first takes about half a full OAS pension off the combined income, as GIS does (OAS Act s. 12(6)(b)). |

## Market assumptions (FP Canada returns fetched once and spot-checked; yields are author decisions, O30)

| Key | Unit | Source URL | Where on the page |
|---|---|---|---|
| `market.cad_equity.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: Canadian equities (compound, before fees) |
| `market.cad_equity.yield` | rate | author decision (O30, 2026-11-19) | reference: XIC Distribution Yield (iShares XIC factsheet, "Portfolio Characteristics", https://www.blackrock.com/ca/investors/en/literature/fact-sheet/xic-ishares-core-s-p-tsx-capped-composite-index-etf-fund-fact-sheet-en-ca.pdf) |
| `market.us_equity.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: U.S. equities (compound, before fees) |
| `market.us_equity.yield` | rate | author decision (O30, 2026-11-19) | reference: MSCI USA Div Yld (%) (MSCI USA index factsheet, "Fundamentals", https://www.msci.com/documents/10199/255599/msci-usa-index-net.pdf) |
| `market.intl_equity.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: International developed-market equities (compound, before fees) |
| `market.intl_equity.yield` | rate | author decision (O30, 2026-11-19) | reference: MSCI EAFE Div Yld (%) (MSCI EAFE index factsheet, "Fundamentals", https://www.msci.com/documents/10199/255599/msci-eafe-index-cad-net.pdf) |
| `market.em_equity.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: Emerging-market equities (compound, before fees) |
| `market.em_equity.yield` | rate | author decision (O30, 2026-11-19) | reference: MSCI Emerging Markets Div Yld (%) (MSCI Emerging Markets index factsheet, "Fundamentals", https://www.msci.com/documents/10199/255599/msci-emerging-markets-index-cad-net.pdf) |
| `market.bonds.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: Fixed income (compound, before fees) |
| `market.bonds.yield` | rate | author decision (O30, 2026-11-19) | reference: XBB Weighted Average Coupon, not the yield to maturity (iShares XBB factsheet, "Portfolio Characteristics", https://www.blackrock.com/ca/investors/en/literature/fact-sheet/xbb-ishares-core-canadian-universe-bond-index-etf-fund-fact-sheet-en-ca.pdf) |
| `market.cash.geometric_return` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Return rates (nominal), section 5 c: short-term rate (compound, before fees) |
| `market.cash.yield` | rate | author decision (O30, 2026-11-19) | equals `market.cash.geometric_return` (the whole return is paid as interest) |
| `market.inflation` | rate | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Inflation rate assumption |
| `market.foreign_withholding_rate` | rate | https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-states-america-convention-consolidated-1980-1983-1984-1995-1997-2007.html | Canada–U.S. tax convention (consolidated to the 2007 protocol), Article X, paragraph 2(b): rate "in all other cases" (portfolio holdings) |
## Planning

| Key | Unit | Source URL | Where on the page |
|---|---|---|---|
| `planning.life_expectancy.female` | age | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Probability-of-survival table, 25% column, female, one entry per current age row (20, 25, … 100) |
| `planning.life_expectancy.male` | age | https://www.fpcanada.ca/docs/professionalsitelibraries/standards/projection-assumption-guidelines.pdf | Probability-of-survival table, 25% column, male, one entry per current age row (20, 25, … 100) |
| `planning.mortality.cpm2014.male` | rate | https://www.cia-ica.ca/app/themes/wicket/custom/dl_file.php?p=36359&fid=13822 | CIA "CPM2014 Mortality Tables" workbook (Tables 1, linked from https://www.cia-ica.ca/publications/214013t1e/), sheet "CPM2014", Composite, Male: qx at ages 18 to 115, base time the start of 2014. FP Canada's 2026 guidelines name this table and scale as the basis of their survival table. Fetched once 2026-12-05 |
| `planning.mortality.cpm2014.female` | rate | https://www.cia-ica.ca/app/themes/wicket/custom/dl_file.php?p=36359&fid=13822 | Same sheet, Female |
| `planning.mortality.cpm_b` | rate | https://www.cia-ica.ca/app/themes/wicket/custom/dl_file.php?p=36359&fid=13822 | Same workbook, sheet "CPM-B": the improvement scale by sex, age (18 to 115) and year, 2015 to 2030; the CIA final report (https://www.cia-ica.ca/publications/214013e/) applies the 2030 rates to every later year |
| `planning.random.volatility` | rate | author decision (R2, R9, 2026-12-05) | reference: FP Canada 2026 Addendum, https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026-addendum.xlsx, tab "Correlation & Standard Dev.", "Standard deviation 20 years (2006-2025)" (annual data), rounded to 4 decimals |
| `planning.random.correlation` | none | author decision (R2, R9, 2026-12-05) | reference: same tab, "Historical correlation 20 years (2006-2025)", made symmetric, rounded to 4 decimals |
| `planning.shapes` | none | author decision | Design values (version 1) |
| `planning.presets` | none | author decision | Design values (version 1) |
| `planning.mixes` | none | author decision, 2026-11-24 (O24) | Design values (version 1) |
| `planning.fee_levels` | none | author decision (O25, 2026-11-19) | Design values (version 1), Fee levels |
| `planning.spending_phases` | none | author decision, 2026-11-24 (O27) | Design values (version 1) |
| `planning.survivor_spending` | rate | author decision | Design values (version 1) |
| `planning.override_margin` | rate | author decision | Design values (version 1) |
| `planning.stress.lower_return` | rate | author decision (WI9, 2026-12-15) | What if: how much lower every asset class returns, every year (WI2: 1 point) |
| `planning.stress.market_fall` | rate | author decision (WI9, 2026-12-15) | What if: how much everything invested falls in the year of the first retirement (WI3: 20%) |
| `planning.stress.inflation` | rate | author decision (WI9, 2026-12-15) | What if: inflation every year of the plan (WI4: 3.5%) |
| `planning.stress.extra_years` | years | author decision (WI9, 2026-12-15) | What if: years added to the last survivor's life expectancy target (WI2: 5; the last survivor only since EV20, 2026-12-23) |
| `planning.stress.spending_increase` | rate | author decision (WI9, 2026-12-15) | What if: how much higher retirement living costs are (WI2: 15%) |
| `planning.stress.early_death_age` | age | author decision (EV12, 2026-12-22) | Early death stress test: the age the insured dies at (70); validated by the author 2026-12-23 |

## Warnings

| Key | Unit | Source URL | Where on the page |
|---|---|---|---|
| `warnings.triggers` | none | author decision | Design values (version 1) |
| `warnings.nudge_steps` | none | author decision | Design values (version 1) |


## Rules without numbers (Stage A, read 2026-11-30)

Rules the engine follows that have no value in the config, read from their source pages for the
Assets stage (design Known gap BA-7). The first column is a rule, not a config key.

| Rule | Source URL | Where on the page | What it says |
|---|---|---|---|
| Principal residence exemption | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/principal-residence-other-real-estate.html | "Disposing of your principal residence"; "Designating a principal residence" > "For 1982 and later years" | A gain on a home that was the principal residence for every year owned is not taxed; a family designates one home per year. The year-by-year formula is Income Tax Act s. 40(2)(b), https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-40.html (not modelled: BA-2) |
| Losses on personal-use property | https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-40.html and https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html | ITA s. 40(2)(g)(iii); T4037 (2025) chapter 2, "Personal-use property (line 9)" | A loss on personal-use property is nil; a gain is taxable; where the cost or proceeds are under $1,000, each counts as $1,000 |
| Deemed sale at death and the spousal rollover | https://www.canada.ca/en/revenue-agency/services/tax/individuals/life-events/doing-taxes-someone-died/prepare-returns/report-income/capital-gains.html | "Taxable capital gains on property, investments, and belongings" | At death, property is treated as sold just before death, unless it passes to a spouse or common-law partner, where the proceeds equal the cost (the representative may elect otherwise) |
| Interest on a rental property's mortgage | https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html | T4036 (Rev. 25) chapter 3, "Line 8710 – Interest and bank charges"; "Expenses you cannot deduct" > "Mortgage principal" | Interest on money borrowed to buy or improve a rental property is deductible; repayments of principal are not |
| A home changed to a rental (design HC2, HC7; read in a browser 2026-12-23) | https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html and https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html | T4036 (Rev. 25) chapter 5, "Change in use"; folio S1-F3-C2 ¶2.48 (which cites ITA s. 45(1)(a); the Act's own page was not read) | The home counts as sold at its fair market value and bought back at the same amount; the gain for the years it was the principal residence is not taxed. An election under s. 45(2) can put this off (T4036, "Special situations"; folio ¶2.48 to 2.50); the engine does not model it |
| Mortgage interest once a home is a rental (design HCR-1; read in a browser 2026-12-23) | https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plan-folio-6-interest/income-tax-folio-s3-f6-c1-interest-deductibility.html | Folio S3-F6-C1 ¶1.35 | **An assumption.** The use that matters is the borrowed money's current use, not its original use. No CRA page read says outright that an existing home mortgage's interest is deductible once the home is rented; the engine deducts it from the year of the move |
| Rental losses | Same T4036 page | Chapter 3, "Rental losses" | A rental loss, from expenses incurred to earn income, is deducted against other income |
| Non-capital losses carried forward | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25200-non-capital-losses-other-years.html | "How long you can carry a non-capital loss"; "Claim a non-capital loss (carryforward)" | Carried forward up to 20 years and deducted on line 25200 to reduce taxable income (the carry-back of 3 years is not modelled) |
| The OAS clawback's income base | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html and https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/repayment.html | "Line 23500 – Social benefits repayment"; "Repayment of Old Age Security pension" | Measured on net income (line 23400, with only the UCCB and RDSP adjustments), so a line 25200 deduction does not reduce it |
| Mortgage interest compounding | https://laws-lois.justice.gc.ca/eng/acts/I-15/page-1.html | Interest Act s. 6 (current to 2026-11-12) | A blended-payment mortgage must state its rate calculated yearly or half-yearly, not in advance. The engine compounds half-yearly, the usual practice for Canadian fixed-rate mortgages |
| Probate deducts only real-property encumbrances | https://www.ontario.ca/laws/statute/98e34 | Estate Administration Tax Act, 1998, s. 1, "value of the estate" (e-Laws currency date 2026-11-26; read in a browser, the page needs JavaScript) | The value of the estate is all the deceased's property less the actual value of any encumbrance on real property |
| Interest on a HELOC or reverse mortgage is deducted only on money borrowed to invest (design D13, D20; read 2026-12-04) | https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-20.html | ITA s. 20(1)(c), marginal note "Interest", under "Deductions permitted in computing income from business or property" (Act current to 2026-11-12) | Interest is deductible only on "borrowed money used for the purpose of earning income from a business or property" (and within a reasonable amount); the use of the money decides it, not what secures the loan. Money the plan borrows to pay living costs is never deducted, even on a loan secured by a rental (D13). A HELOC's part entered as borrowed to buy investments that earn income is deducted from the income of whoever owns the investments (D20, D22); it reduces net income, so it also lowers the OAS clawback. Money a HELOC lends to renovate a rental (Stage EV, EV7) is borrowed to earn income from that property, so its interest is deducted by the rental's owners, by their shares |
| A LIRA or LIF left to the spouse is no longer locked in (design A20) | https://www.ontario.ca/laws/regulation/900909 | R.R.O. 1990, Reg. 909 (Pension Benefits Act), Schedule 3 s. 11 (LIRA) and Schedule 1.1 s. 14 (LIF), "Survivor’s Benefits" (e-Laws currency date 2026-11-27; read in a browser 2026-12-02) | On the owner’s death the spouse is entitled to the value of the account, which may be transferred to an RRSP or RRIF; not if living separate and apart, or if the spouse waived it (not modelled) |
| Nursing-home fees for full-time care are medical expenses, claimable by either spouse (design C4; read 2026-12-04) | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return/attendant-care-care-a-facility.html | "Amounts you can claim as medical expenses" > "Full-time care or specialized care"; "Who can claim these expenses"; "Special rules when claiming the disability amount" (page dated 2026-01-20) | All regular fees paid for full-time care in a nursing home (food, accommodation, nursing care, administration and maintenance) are eligible; extra personal expenses are not. The amounts can be paid by the person or their spouse or common-law partner, so either may claim them. If full-time nursing-home fees are claimed, no one can claim the disability amount for that person, so the plan claims no disability tax credit. Retirement homes are generally not eligible in full (not modelled: the plan treats the care cost entered as eligible) |
