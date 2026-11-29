# Data sources for the rules register

The scripts in `docs/` read the files below from `docs/raw/`, which is not published (it is in
`.gitignore`): download them from the addresses shown. Every file was fetched on 2026-10-10 or
2026-10-11 from the address shown. Files in the first table were used exactly as downloaded:
nothing was edited, renamed apart from where noted, or re-saved.

**These files are not published here.** Some of them hold third-party material that the RBA's
copyright notice says needs the third party's consent: see "Reuse of the RBA's data" in
`rules-register.md` ("Loan rate", answer 8).

## Downloaded files, unchanged

| File | URL | Publication date in the file | Downloaded |
|---|---|---|---|
| `f5-data.csv` | https://www.rba.gov.au/statistics/tables/csv/f5-data.csv | 08-Oct-2026 | 2026-10-10 |
| `f5-series-breaks.csv` | https://www.rba.gov.au/statistics/tables/csv/f5-series-breaks.csv | None shown | 2026-10-10 |
| `f05hist.xlsx` | https://www.rba.gov.au/statistics/tables/xls/f05hist.xlsx | 08-Oct-2026 | 2026-10-10 |
| `f6-data.csv` | https://www.rba.gov.au/statistics/tables/csv/f6-data.csv | 08-Oct-2026 | 2026-10-10 |
| `f06hist.xlsx` | https://www.rba.gov.au/statistics/tables/xls/f06hist.xlsx | 08-Oct-2026 | 2026-10-10 |
| `f1.1-data.csv` | https://www.rba.gov.au/statistics/tables/csv/f1.1-data.csv | 01-Oct-2026 | 2026-10-10 |
| `h4-data.csv` | https://www.rba.gov.au/statistics/tables/csv/h4-data.csv | 20-Aug-2026 (wage series), 03-Sep-2026 (the rest) | 2026-10-11 |
| `g1-data.csv` | https://www.rba.gov.au/statistics/tables/csv/g1-data.csv | 30-Jul-2026 | 2026-10-11 |
| `rba-speech-2026-03-26-graph-data.xlsx` | https://www.rba.gov.au/speeches/2026/xls/sp-ag-2026-03-26-graph-data.xlsx | Speech of 26 March 2026 | 2026-10-10 |

The last file was downloaded as `sp-ag-2026-03-26-graph-data.xlsx` and renamed. Nothing else about
it was changed.

What each one is:

- **F5, Indicator Lending Rates.** Monthly, from January 1959. Source row: "CANSTAR data; RBA" for
  the housing indicator rates, "RBA; Securitisation System" for the securitised-loan series.
- **F6, Housing Lending Rates.** Monthly, from July 2019. Source row: "APRA, RBA".
- **F1.1, Interest Rates and Yields - Money Market - Monthly.** The cash rate target as a monthly
  average, from August 1990. Source row: "RBA".
- **H4, Labour Costs and Productivity.** Quarterly. The Wage Price Index, year-ended growth, from
  September 1998. Source row: "ABS".
- **G1, Consumer Price Inflation.** Quarterly. Year-ended inflation. Source row: "ABS / RBA".
- **The speech's data file.** The numbers behind the graphs in the RBA speech of 26 March 2026,
  including the neutral-rate estimates in Graph 3 (source row: "LSEG; RBA").

## Files made from the downloads

| File | Made from | How |
|---|---|---|
| `f05hist-notes.txt` | `f05hist.xlsx`, sheet "Notes" | The sheet's text, one row per paragraph, unchanged |
| `f06hist-notes.txt` | `f06hist.xlsx`, sheet "Notes" | The same |
| `rba-speech-2026-03-26-graph3-nominal-neutral-rate.csv` | `rba-speech-2026-03-26-graph-data.xlsx`, sheet "Data", columns G to O (Graph 3, "Nominal Neutral Rate") | Every row that has a date and at least one estimate. Dates changed from spreadsheet day numbers to `YYYY-MM-DD`; the estimates are the cell values, unchanged. The file gives the three "Semi structural" columns and the three "TVP-VAR" columns the same heading, so the CSV numbers them 1 to 3 in column order |

`loan-rate-presets.ts` reads `f5-data.csv`, `f6-data.csv`, `f1.1-data.csv`, `h4-data.csv`,
`g1-data.csv` and the neutral-rate CSV. It does not read the spreadsheets.

## Pages saved as text

Each file starts with the page's URL and the date it was opened.

| File | Page | How much |
|---|---|---|
| `rba-copyright-2026-10-10.txt` | RBA, Copyright and Disclaimer Notice | The whole page |
| `apra-copyright-2026-10-10.md` | APRA, Copyright | The whole article text |
| `canstar-terms-of-use-excerpt-2026-10-10.md` | Canstar, Terms of Use (version 26 March 2026) | The definitions used and the "Copyright & Links" paragraph |
| `rba-smp-2026-08-financial-conditions-excerpts.md` | RBA, Statement on Monetary Policy, August 2026, chapter 1 | The paragraphs on the neutral rate and on mortgage rates |
| `rba-speech-2026-03-26-excerpts.md` | RBA speech, "Reassessing Australian Financial Conditions", 26 March 2026 | The paragraphs on the neutral rate and on lending spreads, two endnotes |
| `rba-bulletin-2026-02-credit-markets-excerpts.md` | RBA Bulletin, February 2026, "Recent Changes in Credit Markets and Their Implications for Monetary Policy" | The paragraphs on mortgage spreads and the neutral rate |
| `rba-statistical-tables-and-cash-rate-2026-10-10.md` | RBA, Statistical Tables, and RBA, Cash Rate Target | The F1.1, F5 and F6 entries; the latest 12 cash rate decisions |

Five of these are excerpts, not whole pages: the paragraphs the register relies on were copied by
hand, word for word.

## Yearly update

Each 1 July: download fresh copies of `f5-data.csv`, `f6-data.csv`, `f1.1-data.csv`, `h4-data.csv`
and `g1-data.csv` from the addresses above into this folder, change the dates in the first table, and run
`npx tsx docs/loan-rate-presets.ts` from the repo root. The neutral-rate CSV comes
from a speech and is not refreshed by the RBA: look for a newer RBA publication of those estimates
and replace the file, or leave it and say in the register how old it is.

Low and high are the lowest and highest ten years in a row, for the loan rate and the super
return alike (owner, 2026-10-11). The run length is one constant at the top of each script,
`RUN_MONTHS` and `RUN_YEARS`. Both scripts still print the first figures, five years in a row, as
an alternative.

## Added on 2026-10-11 for the rules, the super return and the ASIC instrument

Everything above is for the "Loan rate" section. The files below are for the other sections of
`rules-register.md`. The pages were read in a browser and their text copied.

**Not published here.** See "Reuse of the funds' figures" in `rules-register.md` ("Super
return", answer 6): the extract below holds six super funds' own figures, and their website terms
do not allow reproduction without consent.

### Pages saved as text

Each file starts with the page's URL and the date it was opened.

| File | Page | How much |
|---|---|---|
| `ato-rules-pages-2026-10-11.md` | Eleven ATO pages: Tax rates - Australian resident; Contributions caps; Super guarantee; Division 293 tax; Salary sacrificing super; Payments from super; Conditions of release; Transition to retirement; Transition to retirement income streams (TRIS); Medicare levy reduction for low-income earners; Low income tax offset | The paragraphs and table rows the register relies on, word for word |
| `ato-withholding-schedule-1-from-2026-07-01.md` | ATO, Schedule 1 - Statement of formulas for calculating amounts to be withheld (published 17 June 2026): four of its pages, and the weekly Scale 2 column of its sample data | Scale 1 and Scale 2 coefficients, the notes on the scales, the method and the rounding rules, word for word. Scales 3 to 6 and the fortnightly and monthly sample data are left out |
| `austlii-income-tax-rates-act-1986-sch7-part1-2026-10-11.md` | Income Tax Rates Act 1986, Schedule 7, Part I, clause 1 (AustLII) | The three tables of resident rates: 2024-25 and 2025-26, 2026-27, and 2027-28 or later |
| `austlii-itaa-1997-cap-indexation-2026-10-11.md` | Income Tax Assessment Act 1997, sections 291-20, 960-265, 960-280 and 960-285 (AustLII). Added by step 2, for the cap's step size and rounding | **The four sections in full.** The formula in subsection 960-285(5) is an image on the page: its alternative text is copied and the fraction written out |
| `asic-instrument-2022-603-compilation-1-2024-09-11.txt` | ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603, compilation No. 1 (F2024C00852), from the Federal Register of Legislation | **The whole text**, endnotes included. Made from the page's HTML with the markup removed; the fractions in the two present-value formulas lose their layout (the file's header says how to read them) |
| `moneysmart-superannuation-calculator-assumptions-2026-10-11.md` | Moneysmart (ASIC), Superannuation calculator, last updated 2 July 2026 | The "Notice", and the parts of "Disclaimers" and "Assumptions" on inflation, contributions, the cap, investment returns, tax and administration fees |
| `super-fund-website-terms-2026-10-11.md` | The website terms or disclaimer of six super funds (AustralianSuper from the Wayback Machine's capture of 3 October 2026, because the live site was down) | The paragraphs on copyright and reuse; for two funds, a note that the page has none |

### Added on 2026-11-02 for the low income super tax offset (step 2c)

| File | Page | How much |
|---|---|---|
| `ato-low-income-super-tax-offset-pages-2026-11-02.md` | ATO, Low income super tax offset (2 August 2023); ATO, new legislation, Low Income Superannuation Tax Offset (17 March 2026); the Parliament's page for the bill (read 2026-10-13; under maintenance on 2026-11-02) | The two ATO pages nearly whole (two sections left out, marked); the bill page's summary and assent |
| `legislation-low-income-super-tax-offset-2026-11-02.md` | Treasury Laws Amendment (Building a Stronger and Fairer Super System) Act 2026, as made; Superannuation (Government Co-contribution for Low Income Earners) Act 2003, compilation No. 28 (both from the Federal Register of Legislation); A New Tax System (Family Assistance) Act 1999, Schedule 3; Income Tax Assessment Act 1997, s 995-1; Taxation Administration Act 1953, Schedule 1, s 16-182; Superannuation Guarantee (Administration) Act 1992, s 17A; Income Tax Rates Act 1986, Schedule 7 (all AustLII) | The 2026 Act's section 2 and Schedule 4 in full; the 2003 Act's Part 2A in full and ss 6(1), 6(2), 13, 15(1) and 17; the other sections as the file says. The two Register texts were downloaded directly (the 2003 Act as epub HTML, the 2026 Act as the Register's Word file) and taken out of the markup by a script |

### Added on 2026-11-04 for the extra amount's drawer (step 5a)

| File | Page | How much |
|---|---|---|
| `ato-concessional-contributions-cap-2026-11-04.md` | ATO, Concessional contributions cap (last updated 2 July 2026), fetched directly | The page from its heading to the end of "Be aware of payment and reporting timelines", word for word; the SMSF section and the rest left out |

### Added on 2026-11-05 and 2026-11-07 for the loan rate and target age drawers (step 5c)

| File | Page | How much |
|---|---|---|
| `f6-data-2026-11-05.csv` | https://www.rba.gov.au/statistics/tables/csv/f6-data.csv, downloaded 2026-11-05 | The whole file, unchanged. Its publication date is still 08-Oct-2026 and it is byte for byte the same as `f6-data.csv`: the latest month is August 2026. Saved under its own name so the loan-rate scripts, which read `f6-data.csv`, are not touched |
| `rba-cash-rate-target-2026-11-05.html` | https://www.rba.gov.au/statistics/cash-rate/, downloaded 2026-11-05 the same way | The whole page as served, unchanged |
| `rba-cash-rate-target-2026-11-05.md` | The two files above | A note: the address and the day each was read, the cash rate table's first seven rows and FLRHOOVA's last three months, word for word |
| `austlii-sis-regulations-1994-sch7-2026-11-07.md` | Superannuation Industry (Supervision) Regulations 1994, Schedule 7 (AustLII), https://classic.austlii.edu.au/au/legis/cth/consol_reg/sir1994582/sch7.html, opened 2026-11-07 in a browser (a script gets HTTP 403) | The whole page text; the two formulas are images, given by their alternative text |

`../src/lib/trial-trail/mortgage-vs-super/rate-today.ts` holds what the first three show (the
month, the rate, the two rises, the new target, the day read). The rules file's `ttrMinimumDraw`
(4%) is read from the fourth.

### A file made from the funds' published returns

| File | Made from | How |
|---|---|---|
| `super-fund-yearly-returns-extract.csv` | A harvest of the six funds' published yearly returns (the addresses are in `rules-register.md`, "Super return", answer 1). Six files: `australian_retirement_trust.json`, `australian_super.json`, `cbus.json`, `hostplus.json`, `rest.json`, `unisuper.json`, harvested on 2 and 3 June 2026 | For one option in each file (Balanced; Balanced; Growth (MySuper); Balanced; Growth; Balanced), every `yearly_returns` entry: the financial year, and the return multiplied by 100 and rounded to four decimal places. The last two columns are the harvest's date and the address it took the figures from. 191 rows. No figure was fetched from a fund's site for this file |

The yearly extract was made from each fund's published yearly returns, collected in June 2026. This
repository does not include the code that collected them.

`super-return-presets.ts` reads this extract, `h4-data.csv`, `g1-data.csv` and
`data/loan-rate-history.csv` (written by `loan-rate-presets.ts`). Since 2026-10-11 it also reads `f6-data.csv`, `f1.1-data.csv`
and the neutral-rate CSV, to set the loan rate's forward-looking reference beside the super
return's. `take-home-pay-gap.ts` reads no file: its rates and
coefficients are typed in from `ato-withholding-schedule-1-from-2026-07-01.md` and
`ato-rules-pages-2026-10-11.md`, and it prints its Scale 2 against twelve rows of the ATO's sample
data.

### Yearly update, for these files

Each 1 July, once the funds have published the year to 30 June:

1. Add the new financial year for each of the six options to
   `super-fund-yearly-returns-extract.csv`, raise `LAST_FY` in `super-return-presets.ts`, and run
   `npx tsx docs/super-return-presets.ts`. FY2026 is not in the extract yet.
2. Open the ATO's Schedule 1 for the new year and its tax-rates, low income tax offset and
   Medicare levy pages, type the new figures into `take-home-pay-gap.ts`, and run
   `npx tsx docs/take-home-pay-gap.ts`. The first block it prints compares the script
   with the ATO's sample data: update those twelve rows from the new schedule.
3. Check the Federal Register of Legislation for a newer compilation of Instrument 2022/603, or
   its replacement: it is repealed on 1 July 2027.
