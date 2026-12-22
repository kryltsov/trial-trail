# Trial Trail - rules and assumptions register

Every number the Mortgage vs Super calculator uses is listed here with its source, the date it was
checked, how it was worked out, and its class.
One section per rule or assumption; the sources behind each one are listed in `docs/data-sources.md`.

## Loan rate

> **The public copy.** Tables of monthly or yearly figures, and each fund's own figures, are not
> published here: their sources' terms need consent. `docs/loan-rate-presets.ts` rebuilds them from the
> sources in `docs/data-sources.md`.

Researched 2026-10-10 and 2026-10-11. Every figure below is printed by one script:

```
npx tsx docs/loan-rate-presets.ts
```

Rates are per cent a year. Months are month-ends, as the RBA publishes them.

Low and high were first worked out on five years in a row. On 2026-10-11 the owner changed them
to ten years in a row, for this rate and the super return alike (F8 in the plan). The script was
re-run and this section rewritten the same day. The first figures are kept as an alternative
(answer 5, and row 8 of the alternatives table).

### The figures

| Figure | Value | Unit | Series ID | Months covered | RBA file published | Opened | Method | Class |
|---|---|---|---|---|---|---|---|---|
| Low | **4.3** | Per cent a year | FILRHLBVD (February 2013 to May 2015), FILRSAVOPI (June 2015 to June 2019), FLRHOOVA (July 2019 to January 2023) | The 120 months February 2013 to January 2023: the lowest such run inside the window, September 2006 to August 2026 | F5 and F6: 8 October 2026 | 2026-10-10 | The lowest average over any 120 months in a row. 4.258 before rounding | Modelling assumption |
| Baseline | **5.4** | Per cent a year | FILRHLBVD, FILRSAVOPI, FLRHOOVA, joined (answer 2) | All 240 months of the window, September 2006 to August 2026 | F5 and F6: 8 October 2026 | 2026-10-10 | The plain average of the 240 monthly rates, each month counted once. 5.421 before rounding | Modelling assumption |
| High | **6.2** | Per cent a year | FILRHLBVD (September 2006 to May 2015), FILRSAVOPI (June 2015 to August 2016) | The 120 months September 2006 to August 2016: the highest such run inside the window | F5: 8 October 2026 | 2026-10-10 | The highest average over any 120 months in a row. 6.189 before rounding | Modelling assumption |
| Today's rate | **6.2** | Per cent a year | FLRHOOVA | August 2026, the latest month published | F6: 8 October 2026 | 2026-10-10 | Read straight from the table. No sum | Historical figure |

The three button figures are classed as modelling assumptions because a click makes one of them
the loan rate for every year of the run. Each is worked out from historical figures, and the
monthly series behind them is written by the script and not published.

Each figure is rounded once, at the end, to one decimal place (halves go up). One decimal place is
how the RBA publishes the rates borrowers pay (table F6), and it is how today's rate is shown.

**The high button and today's rate are the same figure, 6.2%.** That is a cost of ten years in a
row, and it is set out in answer 5.

**The method in plain words, for the page:**

> The RBA publishes the average interest rate that owner-occupiers with variable loans actually
> pay. We took that rate for each of the last 240 months (20 years). For the years before the RBA
> measured it, we used the RBA's published rate for discounted variable loans. The baseline is the
> average of all 240 months. The low is the cheapest ten years in a row inside those 20 years, and
> the high is the dearest ten years in a row.

### 1. Which series

RBA table F5 (Indicator Lending Rates) and table F6 (Housing Lending Rates) between them hold four
candidate series for an owner-occupier's variable rate:

| Series | Table | ID | Published for | What it is, in the RBA's words |
|---|---|---|---|---|
| Standard variable | F5 | FILRHLBVS | January 1959 on | An indicator rate. "'Housing loan' rates are those quoted for loans to owner-occupiers and investors respectively." "'Standard' rates apply to housing loans with facilities such as the option to redraw or make early repayments." |
| Discounted variable | F5 | FILRHLBVD | June 2004 on | An indicator rate. "'Discounted' rates are the interest rates that are offered on standard variable rate housing loans as part of professional packages." |
| Rate paid, securitised loans | F5 | FILRSAVOPI | June 2015 to January 2020 | "'Securitised housing loans' data show average interest rates on outstanding housing loans from the Securitisation Dataset, which covers around a quarter of the market for housing loans". This one is owner-occupier, variable, principal and interest. Discontinued in the April 2020 release: "Alternative series are published in Tables F6–F8." |
| Rate paid, all lenders | F6 | FLRHOOVA | July 2019 on | "Data reported in this table are weighted averages of interest rates reported by each lender participating in the Economic and Financial Statistics (EFS) collection, and measure the interest rates paid by resident borrowers." The lenders covered hold "over 95 per cent of total housing credit". |

The quotes are from the "Notes" sheets of `f05hist.xlsx` and `f06hist.xlsx`.

**What the files hold.** F5 has the long standard series and the
discounted series. F6 starts in July 2019. One thing was not expected: F5 also carries a
rate-actually-paid series for mid-2015 to January 2020.

**A borrower's own rate is closest to the F6 series, FLRHOOVA.** It is the only one that measures
what borrowers with existing loans pay, across nearly all lenders. The two indicator rates are
rates lenders quote. The notes on F5 say of its figures that "these
rates are indicative only".

**Chosen:** the rate paid, wherever the RBA publishes one, and the discounted indicator only for
the months before that. The standard indicator is not used inside the 20-year window.

### 2. How the series are joined

No single series covers 20 years of rates paid, so three are joined. For each month the rule is:
take FLRHOOVA if it exists; if not, FILRSAVOPI; if not, FILRHLBVD. Nothing is added, subtracted or
smoothed at either join.

| Months | Series | Count |
|---|---|---|
| September 2006 to May 2015 | FILRHLBVD, the discounted indicator | 105 |
| June 2015 to June 2019 | FILRSAVOPI, the rate paid on securitised loans | 49 |
| July 2019 to August 2026 | FLRHOOVA, the rate paid, all lenders | 86 |

**The two joins.** _(Cut from the public copy: see the note at the top of this section.)_

**Limits of the join, as the RBA states them.**

- The securitised dataset "covers around a quarter of the market for housing loans", and "loans in
  the dataset may have different characteristics from those not covered by the dataset". FILRSAVOPI
  is principal-and-interest loans only; FLRHOOVA is all variable owner-occupier loans.
- F6: "Data are not break adjusted." F5: "Data are subject to series breaks relating to changes in
  the sample of reporting institutions and lending products over time." The RBA lists one break
  for FILRHLBVD, in June 2019, which is after the last month it is used here.
- F5 is published to two decimal places and F6 to one.

### 3. The window

The main case is the 20 years to the latest month in F6: September 2006 to August 2026, 240
months.

_(Cut from the public copy: see the note at the top of this section.)_

Twenty years is kept as the main case. It is the longest window that needs no standard-indicator
months, and it holds both a long stretch of high rates (2006 to 2011) and a long stretch of low
ones (2013 to 2022).

### 4. The baseline

The baseline is the time-weighted average: the 240 month-end rates are added up and divided by
240. Every month counts once. Months are not weighted by their number of days, and rates are not
weighted by how much was owed in each month.

Result: 5.421, shown on the button as **5.4%**.

### 5. Low and high

**Decided by the owner on 2026-10-11 (F8 in the plan): the lowest and highest ten years in a row,
for this rate and for the super return.** This answer was first written for five years in a row,
and the owner accepted those figures, 3.6 and 7.0, earlier the same day. They are the third row
below.

Four candidates, all on the 20-year joined series:

| Candidate | Low | High | Width | Before rounding | Where it falls |
|---|---|---|---|---|---|
| Lowest and highest single month | - | - | - | - | Not published here |
| 10th and 90th percentile of months | 3.3 | 7.2 | 3.9 | 3.290, 7.241 | Not a period: the months are ranked by rate, wherever they fall |
| Lowest and highest 5-year average (the first figures) | 3.6 | 7.0 | 3.4 | 3.634, 7.010 | August 2017 to July 2022; September 2006 to August 2011 |
| **Lowest and highest 10-year average** | **4.3** | **6.2** | **1.9** | **4.258, 6.189** | **February 2013 to January 2023; September 2006 to August 2016** |

The percentile uses straight-line interpolation between the two nearest ranked months.

**Chosen: the lowest and highest 10-year average.** The reasons:

1. **The calculator holds the rate flat for decades, so the figure on a button has to be a rate
   that lasted.** A single month is not that. ASIC asks for a range "based
   on a realistic range of potential outcomes" (RG 276.170), and warns against "showing a range if
   it is very wide" (RG 276.171(e)).
2. **A percentile ranks months without regard to when they happened.** The 10th percentile is a
   cut-off across months from different years. It is not the rate of any period. A 10-year average
   is a stretch of time a borrower lived through, and it can be named on the page: "the cheapest
   ten years in a row".
3. **One run length has to serve both rates, and five years could not serve the super return.**
   The calculator's grid sets a low and a high loan rate against a low and a high super return,
   so the two pairs have to be made the same way. Five years in a row gave the loan rate 3.6 and
   7.0. The same method gave the super return 0.6 and 11.2: a range 10.6 points wide, with a low
   below wage growth and below inflation ("Super return", answer 4). On ten years in a row the
   pairs are 4.3 and 6.2 here, and 5.8 and 9.5 for the super return.

**What ten years in a row costs.** Stated as plainly as the reasons:

- **The high equals today's rate.** The high button is 6.2% (6.189 before rounding), and the
  average rate borrowers paid in August 2026 is 6.2% (answer 6). A visitor on today's average
  rate has no button above their own rate: the high scenario is rates staying where they are.
  This is the reason ten years was set aside when this answer was first written. The August
  figure does not yet include the rise in the cash rate target on 30 September 2026 (answer 6),
  so a later month's figure can sit above the high button.
- **The range is 1.9 points wide, against 3.4 on five years.** The low is 1.1 below the baseline
  and the high 0.8 above it.
- **The high is not a rare rate.** The rate was at or above 6.2% in 81 of the 240 months, and at
  or below 4.3% in 59.
- **The two runs overlap.** The low run and the high run share 43 months, February 2013 to August
  2016. The two five-year runs shared none.
- **The high rests on the older, quoted rates.** Of the high run's 120 months, 105 are the
  discounted indicator and 15 are the rate paid on securitised loans. None is from F6. The low
  run takes 28 months from the indicator, 49 from the securitised series and 43 from F6. That
  bears on the consent question (open question 1).

**What the page has to say about the range.** These are two scenarios, not a forecast and not
probabilities. In the 240 months, the rate was at or below 4.3% in 59 months and at or above 6.2%
in 81. The longest unbroken spell at or below 4.3% was 59 months (September 2017 to July 2022), and
at or above 6.2% it was 29 months (September 2006, where the window starts, to January 2009). The
window holds 121 runs of ten years in a row, and the two buttons are the lowest and the highest
of them. The 20 years as a whole averaged 5.4%, so a run of 20 or 30 years flat at either button
figure is outside anything in the window. The high button is today's rate, and the page has to
say so.

**Rounding.** Each figure is worked out to full precision and rounded once to one decimal place,
halves up: 4.258 to 4.3, 5.421 to 5.4, 6.189 to 6.2.

### 6. Today's rate

F6 was re-opened on 2026-10-10. The file's publication date is 8 October 2026 and its latest month
is **August 2026**. The average rate paid on outstanding owner-occupier variable loans, all
institutions (FLRHOOVA), was **6.2%**.

The high button is the same figure, 6.2% (answer 5).

One thing the August figure does not include: the cash rate target rose from 4.35% to 4.60% with
effect from 30 September 2026 (RBA, Cash Rate Target page, opened 2026-10-10). F6 for September
and October was not yet published on that day.

**Opened again on 2026-11-05 (step 5c, the plan's F61 item 19).** F6 still has the publication date
8 October 2026 and its latest month is still August 2026, FLRHOOVA 6.2%: the file is byte for byte
the one downloaded on 2026-10-10. The Cash Rate Target page shows a
second rise: +0.25 with effect from 4 November 2026, to 4.85%, after +0.25 on 30 September. The page's "Today's rate" paragraph reads all of this
from one dated fact, `src/lib/trial-trail/mortgage-vs-super/rate-today.ts`, checked 2026-11-05. The
three loan-rate figures are not changed by it: they are averages of fixed stretches to August 2026,
rolled forward in the yearly update.

### 7. Why the baseline is a fair long-run expectation

ASIC: assumptions "may not be reasonable (and may also be misleading) if they rely simply on past
performance figures without any reference to their relevance to future circumstances" (RG
276.210). A 20-year average alone is a past figure. Set beside it here is a reference built from
two things the RBA publishes about the future: its estimates of the neutral cash rate, and the gap
between the cash rate and housing lending rates.

**The neutral cash rate.** The RBA describes the long-run nominal neutral rate as "the cash rate
that neither stimulates nor dampens demand once shocks and structural forces have played out",
with "full employment and inflation at target" (speech, 26 March 2026). The data file published
with that speech gives eight central estimates. _(Cut from the public copy: see the note at the top of this section.)_

The RBA is plain about how soft these numbers are: "in practice neutral rate estimates are very
uncertain", and "the various central estimates span quite a wide range, which reflects the
imprecision with which we can estimate neutral". In August 2026, with the cash rate target at
4.35%, it wrote that "The cash rate is at the top of the range of model-based central estimates of
neutral" (Statement on Monetary Policy, August 2026).

**The gap between the cash rate and the rate borrowers pay.** FLRHOOVA less the cash rate target
(FIRMMCRT, a monthly average):

_(Cut from the public copy: see the note at the top of this section.)_

The RBA's account of why the gap has shrunk: "The spread between the average outstanding variable
mortgage rate and the cash rate has narrowed by around 100 basis points since 2019", and the
drivers "partly reflect cyclical factors that are likely to be temporary" but "also reflect longer
term structural factors that are supporting competition and are more likely to persist" (Bulletin,
February 2026).

**Beside the 3.7% wage growth figure** (RG 276.205, 276.207). ASIC's two default inflation rates
are 3.7% for wages and 2.5% for prices, and the 2.5% "is based on the midpoint of the Reserve Bank
of Australia's target range for consumer price inflation" (RG 276.191, 276.192).

_(Cut from the public copy: see the note at the top of this section.)_

**Decided by the owner on 2026-10-11 (F2 in the plan): neither rate is lifted, this one or the
super return.** The buttons show 4.3, 5.4 and 6.2. What the page owes in return, from the plan's
F2 row: each drawer says in plain words that wages grew about 3% a year in the years its figures
come from and not the 3.7% the tool uses by default, and that the visitor can change the
wage-growth figure.

### 8. Reuse of the RBA's data

Read: the RBA's Copyright and Disclaimer Notice, in full.
This is a reading of that page by the register's author, not legal advice.

**What the notice allows.** Most RBA material is under a Creative Commons Attribution 4.0
International licence. Numbers are a separate class, "Financial Data", under their own terms
(section 5): they "may be used, reproduced, published, communicated to the public or otherwise
referenced for personal or commercial use only if it is not stated, represented or in any way
implied (other than in respect of proper attribution as required by Section 3 above) that the RBA
endorses" the use. The cash rate has matching terms (section 4).

**The attribution wording the RBA asks for** (section 3):

> Source: Reserve Bank of Australia [year] OR Source: RBA [year]

"Attribution cannot be done in any way that suggests that the RBA endorses you or your use of the
RBA Material."

**What the notice does not allow without someone else's consent.** "Third Party Material" is
excluded from the licence. It is material "reproduced in whole or in part in the form supplied by
the third party and published as having a third party source", or "used by the RBA to derive or
prepare other material published as having both a RBA and a third party source". It "may not be
reproduced, published, communicated to the public, adapted or otherwise used in whole or part
without obtaining the consent of the third party (specifically or, if the material has been
published by a third party, under published licence terms or other terms of use)." The notice
adds that this covers "data, graphs and tables that show a third party source, alone or with a RBA
source".

Each file names its source in a "Source" row. Against that rule:

| Series | Source row in the file | Position |
|---|---|---|
| FIRMMCRT, cash rate target (F1.1) | "RBA" | RBA's own. Reusable with attribution and no implied endorsement |
| FLRHOOVA, rate paid (F6) | "APRA, RBA" | Third Party Material on the notice's own wording. APRA's copyright page puts "All material presented on this website" under CC BY 4.0, with attribution "© Australian Prudential Regulation Authority 2024". Neither page says whether that reaches figures the RBA compiles from APRA's returns. **Not settled** |
| FILRSAVOPI, securitised loans (F5) | "RBA; Securitisation System" | The notice does not say whether the Securitisation System counts as a third party. **Not settled** |
| FILRHLBVD and FILRHLBVS, indicator rates (F5) | "CANSTAR data; RBA" | Third Party Material. Canstar publishes no licence for this data. Its website terms say "you may not reproduce, transmit, disseminate, sell, or publish information on the Media without prior written permission". **Needs Canstar's written consent** |
| Neutral-rate estimates (speech data file) | "LSEG; RBA" | Third Party Material. **Needs LSEG's consent** to republish the file. This register does not quote them |
| GWPIYP, wage growth (H4), and GCPIAGYP, inflation (G1) | "ABS" and "ABS / RBA" | Third Party Material. The notice says "The conditions for using ABS data are available on the ABS website". That page was **not read**. This register quotes only averages worked out from the two series |

**What that means for this public MIT repository.**

- An MIT licence on the repository cannot cover the RBA's data or anyone else's. Any data file
  that is published needs a notice beside it saying the data is not under the repository's
  licence, with the RBA's attribution line.

The position that needs nobody's consent is a public repository that carries the script and the
download addresses and leaves out the downloaded files and the monthly series. Whether the three button figures themselves
count as "otherwise used" Third Party Material is open question 1.

### Alternatives table

_(Cut from the public copy: see the note at the top of this section.)_

### Decided

1. **Low and high are the lowest and highest ten years in a row, for both rates.** Owner,
   2026-10-11. F8. Here that is 4.3 and 6.2 around a baseline of 5.4. The first figures, 3.6 and
   7.0 on five years in a row, are row 8 of the alternatives table.
2. **Neither rate is lifted for ASIC's 3.7% wage growth.** Owner, 2026-10-11. F2. The lifted
   figures are row 13, and what the page owes in return is at the end of answer 7.
3. **The super-return figures and the same window** (this was open question 3). The super figures
   come from July 2005 to June 2025, which shares 226 of this window's 240 months, and v1 uses
   those years ("Super return", answer 2). F17, which follows from the owner's F9 decision of
   2026-10-11. Whether to lift for wage growth is item 2.

### Open questions

The numbers are the ones the questions had before 2026-10-11, because other parts of this
register refer to them.

1. **Consent to republish.** Three things are not settled by the pages read: whether APRA's CC BY
   licence covers the F6 figures; whether the Securitisation System series is third-party
   material; and whether a figure worked out from Canstar-sourced months (the baseline; the high,
   105 of whose 120 months are Canstar-sourced; and the low, 28 of whose 120 are) is itself
   restricted. The notice gives one address
   for enquiries about use: the enquiry address on the RBA's copyright page. Canstar's consent for the F5 indicator series has
   not been asked for, and the ABS's conditions for its wage and price series have not been read.
   For scale: a window with no Canstar-sourced month can start no earlier than
   June 2015. That is 135 months, and the same method on it gives 4.5, 4.7 and 4.7 (4.514, 4.659,
   4.654): too short a window for ten years in a row to give a high above the baseline (answer
   3).
2. **What borrowers paid before June 2015.** No rate-paid series is published for those months,
   so the indicator cannot be checked against one. The two agree when they first overlap. The RBA
   also writes that "Lenders have historically priced new variable rates below average outstanding
   mortgage rates" (Bulletin, February 2026), and the indicator is a rate quoted for new loans. If
   that held before 2015, the 105 indicator months are, if anything, a little under what the
   average borrower paid. The size is not known.
3. Moved to "Decided", item 3. The super-return section is written: "Super return", below.
4. **The age of the neutral-rate estimates.** The eight estimates are for December 2025, from a
   speech in March 2026. The August 2026 Statement says the market-based model has since been
   re-estimated and its estimates "shifted a bit lower", and gives no numbers in its text. Newer
   numbers were not found. The next Statement on Monetary Policy is the place to look.
5. **The September 2026 cash rate rise** is not yet in today's rate (answer 6).

### Blocked links

None. Every page needed was read. The Wayback Machine was not needed.

### Sources

Only pages and files that were opened. All opened 2026-10-10, except tables H4 and G1, opened
2026-10-11.

- RBA, Statistical Tables. https://www.rba.gov.au/statistics/tables/
- RBA, table F5, Indicator Lending Rates, publication date 8 October 2026.
  https://www.rba.gov.au/statistics/tables/csv/f5-data.csv and
  https://www.rba.gov.au/statistics/tables/xls/f05hist.xlsx (sheet "Notes")
- RBA, table F5, series breaks. https://www.rba.gov.au/statistics/tables/csv/f5-series-breaks.csv
- RBA, table F6, Housing Lending Rates, publication date 8 October 2026.
  https://www.rba.gov.au/statistics/tables/csv/f6-data.csv and
  https://www.rba.gov.au/statistics/tables/xls/f06hist.xlsx (sheet "Notes")
- RBA, table F1.1, Interest Rates and Yields - Money Market - Monthly, publication date 1 October
  2026. https://www.rba.gov.au/statistics/tables/csv/f1.1-data.csv
- RBA, table H4, Labour Costs and Productivity, series GWPIYP, publication date 20 August 2026.
  https://www.rba.gov.au/statistics/tables/csv/h4-data.csv
- RBA, table G1, Consumer Price Inflation, series GCPIAGYP, publication date 30 July 2026.
  https://www.rba.gov.au/statistics/tables/csv/g1-data.csv
- RBA, Cash Rate Target. https://www.rba.gov.au/statistics/cash-rate/
- RBA, Copyright and Disclaimer Notice. https://www.rba.gov.au/copyright/
- RBA, Statement on Monetary Policy, August 2026, chapter 1, Financial Conditions.
  https://www.rba.gov.au/publications/smp/2026/aug/financial-conditions.html
- Kent C, "Reassessing Australian Financial Conditions", speech, 26 March 2026, Reserve Bank of
  Australia. https://www.rba.gov.au/speeches/2026/sp-ag-2026-03-26.html and its data file,
  https://www.rba.gov.au/speeches/2026/xls/sp-ag-2026-03-26-graph-data.xlsx
- Jennison S, J Spiller and P Wallis, "Recent Changes in Credit Markets and Their Implications for
  Monetary Policy", RBA Bulletin, 26 February 2026.
  https://www.rba.gov.au/publications/bulletin/2026/feb/recent-changes-in-credit-markets-and-their-implications-for-monetary-policy.html
- APRA, Copyright. https://www.apra.gov.au/copyright
- Canstar, Terms of Use, version 26 March 2026. https://www.canstar.com.au/terms-of-use/
- ASIC, Regulatory Guide 276, September 2024 (file updated April 2026), paragraphs RG 276.166 to
  276.172, 276.188 to 276.197 and 276.205 to 276.211.
  https://download.asic.gov.au/media/tlbldlxj/rg276-published-13-september-2024-20260402.pdf
  (read from the copy saved on 2026-10-10)

Source: Reserve Bank of Australia 2026.

## Rules fixed by law

Re-opened 2026-10-11. Each rule below was read on its primary page that day; the text is saved in
copies listed in `docs/data-sources.md`. Every row was opened on 2026-10-11,
except rows 33 to 39 (the low income super tax offset), which step 2c read on 2026-10-13 and opened
again on 2026-11-02 to save them (copies listed in `docs/data-sources.md`).

Class is one of the four the plan uses: a rule, a historical figure, a modelling assumption, or
the visitor's input. Everything in this section is a rule.

### The rules

| # | Rule | Value | Unit | Took effect | Next indexed or changes | Source, and the date on the page |
|---|---|---|---|---|---|---|
| 1 | Concessional contributions cap | **32,500** | AUD a year | 1 July 2026 | Indexed "in line with average weekly ordinary time earnings (AWOTE)". It was $30,000 for 2024-25 and 2025-26. The page shows no figure for 2027-28 | ATO, Contributions caps, 11 September 2026 |
| 2 | What counts toward the cap | "employer contributions (including contributions made under a salary sacrifice arrangement)" and "personal contributions claimed as a tax deduction", across all funds | - | - | - | Same page |
| 3 | Super guarantee | **12** | Per cent of qualifying earnings | 12.00 from 1 July 2025. The base changed on 1 July 2026 from ordinary time earnings to qualifying earnings | The ATO's table shows 12.00 for "1 July 2027 onwards": no further change is in the table | ATO, Super guarantee, 17 April 2026 |
| 4 | Maximum contribution base | **270,830** | AUD of earnings a year | 1 July 2026 (it was a quarterly figure before) | "Concessional contributions cap × 100 ÷ charge percentage", so it moves when the cap moves | Same page |
| 5 | Tax on concessional contributions | **15** | Per cent, taken in the fund | Not dated on the page | Not indexed. A change needs legislation | ATO, Salary sacrificing super, 21 April 2026 |
| 6 | Salary sacrifice and the employer's 12% | Sacrificed amounts "do not reduce the amount that your employer calculates your super entitlement on" and do not "count towards the amount of super guarantee contributions that your employer makes" | - | - | - | Same page |
| 7 | Resident tax rates, 2026-27 | 0 to $18,200: nil. $18,201 to $45,000: **15c** for each $1 over $18,200. $45,001 to $135,000: $4,020 plus **30c** over $45,000. $135,001 to $190,000: $31,020 plus **37c** over $135,000. $190,001 and over: $51,370 plus **45c** over $190,000 | AUD | 1 July 2026 | Row 8. The thresholds are fixed amounts in the Act, with no indexation rule | ATO, Tax rates – Australian resident, 13 August 2026; Income Tax Rates Act 1986, Schedule 7, Part I |
| 8 | Lowest resident rate from 2027-28 | **14** | Per cent, on $18,201 to $45,000 | 1 July 2027, "for the 2027 - 28 year of income or a later year of income". Already in the Act | The other three rates and all four thresholds are the same in the 2027-28 table | Income Tax Rates Act 1986, Schedule 7, Part I, clause 1 (AustLII) |
| 9 | Medicare levy | **2** | Per cent of taxable income | Not dated on the pages read | Not indexed | ATO, Tax rates – Australian resident ("The above rates do not include the Medicare levy of 2%"); ATO, Schedule 1, notes on the scales |
| 10 | Medicare levy low-income thresholds, single | No levy at or below **28,011**; reduced levy up to **35,013** | AUD of taxable income | 2025-26 | **The page has no figures for 2026-27.** It links to a different page for each of the four years before | ATO, Medicare levy reduction for low-income earners, 30 June 2026 |
| 11 | Low income tax offset | $700 up to $37,500; less 5c for each $1 above $37,500; from $45,001, $325 less 1.5c for each $1 above $45,000; nil from $66,667 | AUD | Not dated on the page | Not indexed | ATO, Low income tax offset, 8 June 2026 |
| 12 | Division 293 threshold | **250,000** | AUD of income plus concessional contributions | Not dated on the page (key-numbers.md records "2017-18 onwards") | Not indexed | ATO, Division 293 tax on concessional contributions by high-income earners, 24 August 2026 |
| 13 | Division 293 tax | **15** | Per cent "of the excess over the threshold or the taxable super contributions, whichever is less" | - | - | Same page |
| 14 | Preservation age | **60** | Years, for anyone born "From 1 July 1964" | Phase-in complete | None | ATO, Payments from super, Table 12, 16 September 2026; ATO, Conditions of release, 13 October 2025 |
| 15 | Transition-to-retirement income stream: who can start one | A member who "has reached their preservation age and begins a transition-to-retirement income stream" | - | - | - | ATO, Conditions of release |
| 16 | TTR maximum | **10** | Per cent of the account balance "on the start date of a TRIS for the year it starts, or on 1 July for each subsequent year" | - | Not indexed | ATO, Transition to retirement income streams (TRIS), 2 April 2025 |
| 17 | TTR maximum in the first year | Not reduced: "don't reduce the maximum annual pension payment limit for a financial year if the TRIS started in that year on a day after 1 July". Not rounded | - | - | - | Same page |
| 18 | TTR minimum, under 65 | **4.0** | Per cent a year | "2023-2024 onwards" | The page calls its factors "indicative only" and points to the SIS Regulations for pro-rating and rounding. **In the rules file since step 5c as `ttrMinimumDraw`, checked 2026-11-07** against the Regulations themselves: Schedule 7, clause 1 and its table, item 1, "Under 65", factor 4; clauses 4A and 4B reduce it only for years up to 2022-23. In the year a pension starts the minimum is cut by the days left (clause 3), and is nil if it starts on or after 1 June (clause 4), so the page says "Each full year" (the owner, 2026-11-07). Quoted on the page only: the calculator always draws the maximum | ATO, Payments from super, Table 11; Superannuation Industry (Supervision) Regulations 1994, Schedule 7 (AustLII, copies listed in `docs/data-sources.md`) |
| 19 | TTR cannot pay a lump sum while working | "you can only access your super benefits as a 'non-commutable' income stream" | - | - | - | ATO, Transition to retirement, 5 June 2026 |
| 20 | Lump sum from 60 | Open to a member who "ceases an employment arrangement on or after reaching 60 years old", who "has reached their preservation age and retires", or who "is 65 years old (even if they haven't retired)" | - | - | - | ATO, Conditions of release |
| 21 | A job ending after 60, while another continues | "they may cash all benefits accumulated up to that time. All amounts accrued after that date will be preserved" | - | - | - | Same page |
| 22 | Tax on a lump sum at 60 or over, taxed fund | Taxed element: "Nil – amount is non-assessable, non-exempt income" | - | - | - | ATO, Payments from super, Table 13 |
| 23 | Tax on TTR payments at 60 or over | "the pension payments will generally be received tax-free" | - | - | - | ATO, Transition to retirement income streams (TRIS) |
| 24 | Tax on earnings, TTR not in the retirement phase | **15** | Per cent | - | - | Same page: "Earnings from assets supporting a TRIS that is not in the retirement phase will be taxed at 15%" |
| 25 | Tax on earnings, accumulation | "up to 15%" | Per cent | - | - | Moneysmart, Tax and super, 29 September 2026: "Investment earnings in your accumulation account are taxed at up to 15%" |
| 26 | ASIC's default rate for wage growth | **3.7** | Per cent a year (`r` is 0.037) | "if this formula is used on or after 1 January 2025". It was 0.04 as made in 2022 | ASIC "will review the default inflation rates and amend ASIC Instrument 2022/603 if we consider there has been a material change" (RG 276.193). The instrument is repealed on 1 July 2027 | Instrument 2022/603, section 4, "present value", compilation No. 1; RG 276.188, 276.191 |
| 27 | ASIC's default rate for prices | **2.5** | Per cent a year (`s` is 0.025) | Unchanged since the instrument was made | As row 26 | Same section; RG 276.192 |
| 28 | ASIC's assumed retirement age, no age entered | **67** | Years, for a person under 67 or whose age is not known. With an age entered: the greater of that age and the preservation age (row 14). For a person 67 or over: their age on their next birthday (cannot arise: the calculator refuses anyone 60 or over). For a person with a super product in the retirement phase: their current age (not asked) | Since the instrument was made | As row 26: the instrument is repealed on 1 July 2027. **In the rules file since the simple version's step 2, checked 2026-11-17** against copies listed in `docs/data-sources.md`; **since step 4 (2026-11-19) in `RULES_2026_27` as `assumedRetirementAge`, a row of the page's rules table**. Used only to switch today's dollars from wage growth to prices, when the visitor leaves the optional retirement age field blank (step 4 replaced the target age with it: ASIC 7(1)(d) Note 1) | Instrument 2022/603, section 4, "assumed retirement age", paragraph (b)(ii)(A), compilation No. 1 |

The plan's first row, the loan rate today (6.2%, RBA table F6, August 2026), was re-opened by
the loan-rate research on 2026-10-10 and is in "Loan rate", answer 6. It was not opened again.

### Against the plan's section 5

**No value in the plan's table is wrong.** Every figure in it matches the page read today. What
the pages add or sharpen:

- **Super guarantee.** The 12% has applied since 1 July 2025, and since 1 July 2026 it is 12% of
  "qualifying earnings" (row 3). The plan gives no date.
- **The employer's 12% stops at a ceiling.** An employer does not have to pay on earnings above
  $270,830 a year (row 4). Twelve per cent of $270,830 is $32,499.60, the whole cap.
- **The Medicare levy's low-income thresholds for 2026-27 are not published** (row 10). The plan
  leaves the low-income reduction out of v1, so no figure in the plan depends on them.
- **Lump sum from 60.** A job ending after 60 releases what was in the account on that day, not
  what is added afterwards (row 21).
- **Tax on super earnings.** Under decision D4 the visitor's super return is one number "after
  fees and tax", so rows 24 and 25 are already inside it. They are facts about the figure, not
  rates the calculation applies.
- **Preservation age.** One ATO page says "From 1 July 1964" and the other "After 30 June 1964".
  The two mean the same day.

### The plan's treatment: rules as legislated, the cap held

The plan (section 4, "What the engine does", item 1): "Tax rates follow the law as legislated (the
lowest rate falls to 14% from 1 July 2027); the cap is held at today's figure."

That is the plan's sentence as it stood when this section was written. Its second half has since
been decided the other way (below), and the plan was changed to match.

What ASIC's guide says:

> RG 276.198: "Trustees and other providers of superannuation forecasts must assume that current
> taxation conditions and other legal factors (i.e. statutory assumptions) will remain unchanged."
>
> RG 276.199: "it is not possible to anticipate the changes in taxation conditions and other legal
> factors that may occur over the course of a user's life, unless these future changes have
> already been specified in legislation (e.g. scheduled increases in the superannuation guarantee
> rate)."

The instrument defines the term: "statutory assumption means an assumption that reflects a rate or
amount fixed by legislation", with the note "Statutory assumptions include a rate of taxation, the
minimum drawdown rules for payments of superannuation pensions and the rate of compulsory
superannuation contributions."

**Tax rates: confirmed.** The 14% rate from 1 July 2027 is "already ... specified in legislation"
(row 8), so a run that starts in 2026-27 uses 15% for that year and 14% after it. The four
thresholds have no indexation rule in the Act, so "unchanged" means the same dollar amounts in
every later year.

**The cap: the sources point the other way.** Three things were read:

1. The cap's own rule is indexation. The ATO: the cap "is $32,500 as a result of indexation in
   line with average weekly ordinary time earnings (AWOTE)". A rule that "will remain unchanged"
   is a rule that keeps indexing.
2. ASIC's own calculator indexes it. Moneysmart's superannuation calculator: "We assume that the
   concessional contribution cap will increase in future years with wage inflation once $2,500
   steps are reached."
3. RG 276.194: "We think that it is reasonable to assume that some factors increase at the rate of
   wage inflation, and others at the rate of consumer price inflation. We also think it is
   reasonable to use the inflation rates specified in ASIC Instrument 2022/603 for these growth
   rates." Its examples are contributions and the age pension, not the cap.

So "held at today's figure" matches these sources when it means $32,500 in today's dollars, which
is a cap that grows with the wage-growth assumption in $2,500 steps. It does not match them when
it means $32,500 in the dollars of every future year. The size of the difference, as arithmetic
on the plan's own assumptions: with wages growing 3.7% a year, $32,500 fixed in future dollars is
worth $15,715 in today's dollars after 20 years (32,500 ÷ 1.037^20), and a salary of $150,000
today has an employer contribution equal to the whole fixed cap after about 16 years
(270,833 ÷ 150,000 = 1.037^16.3).

**Decided by the owner on 2026-10-11 (F10 in the plan): the cap grows with the wage-growth
figure, in $2,500 steps.** The cap is $32,500 in the first year of a run (row 1). In each later
year the engine grows it with the wage-growth figure the visitor has set, 3.7% a year by default,
and moves it only in whole steps of $2,500. That is the reading the three sources above support.
The growing cap is the tool's assumption, not an amount fixed by law, so the page lists it among
its assumptions. The employer's ceiling (row 4) moves with the cap.

**Not confirmed, and not for this register to confirm:** the $2,500 step and the way a grown
figure is rounded to a step were read in Moneysmart's assumptions, not in the Act (open question
1). Step 2 opens the Act for both before any code uses them. No cap figure for a later year is
written here, because each one depends on that rounding.

**Confirmed by step 2 on 2026-10-11:** the step is $2,500 and the rounding is down. The Act's
words, what they add, and the cap for each of the first five years are in "The cap's indexation
in the Act", below.

**One consequence of "tax rates as legislated" that the plan does not mention.** The thresholds
stay at $45,000, $135,000 and $190,000 while the salary grows 3.7% a year. A salary of $80,000
passes $135,000 after about 14 years and $190,000 after about 24 (135,000 ÷ 80,000 = 1.037^14.4;
190,000 ÷ 80,000 = 1.037^23.8). From then on the offset trail's dollar is taxed at 37% and then
45%, plus the levy, where today it is taxed at 30%. That is what RG 276.198 asks for where the law
has no indexation rule. The Moneysmart calculator's assumptions say nothing about income tax
thresholds, because it does not work out income tax.

### The cap's indexation in the Act

Opened by step 2 on 2026-10-11: four sections of the Income Tax Assessment Act 1997, on AustLII,
saved in full in copies listed in `docs/data-sources.md`. Everything in this
subsection is a rule, except the engine's rule at the end, which is a modelling assumption.

| # | Rule | Value | Source |
|---|---|---|---|
| 28 | The cap's base amount | **25,000** AUD, "for the 2017 - 2018 financial year". For a later year, "the amount worked out by indexing annually the amount mentioned in paragraph (a)" | s 291-20(2) |
| 29 | How the cap is indexed | "(a) first, multiplying its base amount ... by its indexation factor ...; and (b) next, rounding the result in paragraph (a) down to the nearest multiple of its rounding amount" | s 960-285(2) |
| 30 | The cap's rounding amount | **2,500** AUD | s 960-285(7), table item 2 ("Item 9 (concessional contributions cap)") |
| 31 | The indexation factor | The index number "for the quarter ending on 31 December just before the start of the relevant ... financial year", over the index number for "the quarter ending on 31 December 2016". Worked out "to 3 decimal places (rounding up if the fourth decimal place is 5 or more)". "You do not index the amount if the indexation factor is 1 or less" | s 960-285(3)(b), (4), (5), (6) |
| 32 | The index number | "the estimate of full - time adult average weekly ordinary time earnings for the middle month of the quarter first published by the Australian Statistician in respect of that month" | s 960-280(4), which s 960-285(7) points to for the cap |

**What this confirms.** The step is $2,500 and the rounding is down. Both are as Moneysmart's
assumptions and the plan's F10 have them.

**What it adds.** The law does not grow last year's cap. Each year it multiplies $25,000 by the
earnings ratio since the December quarter of 2016 and rounds that down. So the figure before
rounding that sits behind today's $32,500 is somewhere from $32,500 up to, and not including,
$35,000 (an indexation factor from 1.300 to 1.399). The exact figure needs the two earnings
figures, for November 2016 and November 2025. Neither is in the repo, and the ABS page that
publishes them was not opened.

**The rule the engine uses. Decided by the owner on 2026-10-11, in step 2's plan:**

> cap for a year = $32,500 x (1 + wage growth) ^ (years after 2026-27), rounded down to a
> multiple of $2,500

With wage growth of 3.7%:

| Financial year | Before rounding | Cap |
|---|---|---|
| 2026-27 | $32,500.00 | $32,500 |
| 2027-28 | $33,702.50 | $32,500 |
| 2028-29 | $34,949.49 | $32,500 |
| 2029-30 | $36,242.62 | $35,000 |
| 2030-31 | $37,583.60 | $37,500 |

Also $45,000 in 2036-37 and $65,000 in 2046-47, the figures in the plan's F10 row.

**What that rule costs.** It starts from $32,500, the lowest the figure before rounding can be.
So at the same wage growth the engine's cap is never above what the Act's own sum would give,
and it can reach $35,000 up to two years later than the Act's sum would (in 2029-30, where a
true factor near 1.350 would reach it in 2027-28). The alternative is to hold the true factor in
the rules file, which needs the two ABS figures and one more at each 1 July update.

**The employer's ceiling in later years** (row 4: cap x 100 ÷ 12). The engine uses the published
$270,830 for 2026-27. For a later year it works out that year's cap x 100 ÷ 12 and rounds down
to $10, which is the rounding that turns $270,833.33 into the published figure: $291,660 in
2029-30 and $312,500 in 2030-31. **Not confirmed:** the $10 rounding is read off that one
published figure. The super guarantee law that sets it was not opened. It moves a year's
employer contribution by at most $1.20.

### The low income super tax offset: flagged, not worked out

Added by step 2c (F49 in the plan). Read on 2026-10-13 on the pages below, and opened again on
2026-11-02 to save them; nothing had changed. Every row is a rule. The 2003 Act is the
Superannuation (Government Co-contribution for Low Income Earners) Act 2003, compilation No. 28;
the 2026 Act is the Treasury Laws Amendment (Building a Stronger and Fairer Super System) Act 2026,
No. 8 of 2026 (assent 13 March 2026).

| # | Rule | Value | Source |
|---|---|---|---|
| 33 | The rate | **15%** "of the total of the person's concessional contributions for the financial year that corresponds to the income year". Not changed by the 2026 Act | The 2003 Act, s 12E(2)(a) |
| 34 | The yearly limit | 2026-27: **$500**. From 2027-28: a formula, eligibility threshold amount x charge percentage / 100 x 15 / 100, which is 45,000 x 12 / 100 x 15 / 100 = **$810** | s 12E(2)(b); the 2026 Act, Schedule 4, items 2 and 3 (new s 12E(3A)); "charge percentage means 12", Superannuation Guarantee (Administration) Act 1992, s 17A(2) |
| 35 | The floor | **$10**: "if the amount worked out under paragraph (a) is less than $10 - $10". Not changed | s 12E(2)(c) |
| 36 | The income limit | 2026-27: adjusted taxable income "does not exceed **$37,000**". From 2027-28: "the dollar amount mentioned in item 1 of the table for that income year in Part I of Schedule 7 to the Income Tax Rates Act 1986", which for 2027-28 is **$45,000** (item 1, "does not exceed $45,000") | s 12C(1)(b); the 2026 Act, Schedule 4, item 1; Income Tax Rates Act 1986, Schedule 7, Part I (opened again 2026-11-02) |
| 37 | The income tested | Adjusted taxable income, Schedule 3 to the A New Tax System (Family Assistance) Act 1999, "disregarding clauses 3 and 3A": taxable income, plus adjusted fringe benefits, target foreign income, total net investment loss, tax free pension or benefit and "reportable superannuation contributions", less deductible child maintenance. Reportable superannuation contributions are reportable employer superannuation contributions (where the person has "the capacity to influence the size of the amount", that is salary sacrifice) plus deducted personal contributions | s 12C(1)(b); Schedule 3, clause 2(1); Income Tax Assessment Act 1997, s 995-1; Taxation Administration Act 1953, Schedule 1, s 16-182(1) |
| 38 | Other conditions | 10% or more of total income from work as an employee or a business (s 6(1)(b)); not the holder of a temporary visa, New Zealand citizens excepted (s 6(1)(f)); the fund holds the person's tax file number (the ATO page: "Without your TFN, your super fund can't accept a LISTO payment"); contributions to constitutionally protected funds and similar are disregarded (s 12E(3)) | s 12C(1)(c), (d); s 6; the ATO page |
| 39 | When and where it is paid | After the year ends. The Commissioner determines it (s 13) and pays it "on or before the payment date", which "is to be worked out in accordance with the regulations" (s 17). With too little information "12 months after the end of the income year", on an estimate (s 12C(2)). Paid to the fund for the person's account, or as s 15(1) sets out; the ATO page: "paid directly into your super fund account". The regulations were not opened | ss 12C(2), 13, 15(1), 17; ATO, Low income super tax offset, 2 August 2023 |

**The change from 1 July 2027 is in legislation.** The 2026 Act's commencement table, item 4,
gives Schedule 4 the commencement "1 July 2027." Schedule 4, item 4: "The amendments made by this Schedule apply to the
2027-28 income year and later income years." So under RG 276.198 to 276.199 it is applied from
2027-28, as the 14% tax rate is. What the TTR book's research did not have: the new limits are not
dollar amounts in the Act. The income limit is the top of the lowest tax band, and the yearly limit
is worked from it and the super guarantee percentage. An open point in earlier research (whether 15% stays) is
answered: Schedule 4 does not touch it.

**Neither limit is indexed.** In 2026-27 both are plain dollar amounts with no indexation rule.
From 2027-28 they follow the lowest tax band, which has no indexation rule (F11), and the 12%, which
has no further change in the law. The engine holds $45,000 and $810 in every later year, so a
growing salary can pass the limit, as it passes the tax thresholds. A test ties the 2027-28 figures
to the other rules (`super-offset-2027-28-follows-the-act.test.ts`), so a 1 July update that moves
the band or the 12% fails until the offset follows.

**How the engine's figure maps to the law's.** For one job with salary S, sacrifice already in
place E and an amount tested X, taxable income in the super trail is S - E - X and the reportable
contributions add E + X back. The income tested is S, the salary before any sacrifice, in every
trail: salary sacrifice does not bring anyone under the limit. The engine compares the salary with
the year's limit. Its figure can be out both ways. It is too low when the person has other income
(interest, dividends, rent, a second job), reportable fringe benefits, a net investment loss or
foreign income, and the flag can then show for someone the law would not pay. It is too high when
the person has tax deductions (the ATO's own example: $32,000 with $1,000 of deductions is tested at
$31,000), and the flag can then be missed. The 12% is required by law, so its size is not the
person's to influence and it is not a reportable contribution; it is still a concessional
contribution the offset is paid on (the ATO page: "including super guarantee amounts").

**Decided by the owner on 2026-10-13 (F49), in step 2c's plan: flagged, not worked out.** No
trail's figure changes. For each year of the run the engine works out:

> offset on C = nil when C is nil; otherwise 15% of C, no less than $10, no more than the year's
> limit, when the salary is not above the year's income limit
>
> not counted = offset on (employer's contribution + existing sacrifice + extra added) less offset
> on (employer's contribution + existing sacrifice)

where the employer's contribution and the existing sacrifice are for the whole year (every trail
has them), and the extra added is the amount tested that year for the months it was added in (none
after the goal month). The flag, `LOW_INCOME_SUPER_OFFSET_NOT_COUNTED`, is raised for the first year
in which that is a cent or more, and carries that year's amount. Where the employer's 12% alone
earns the whole offset, every trail gets the same payment and nothing is flagged: in 2026-27 that is
every salary from $27,778 (500 / 0.15 / 0.12) to $37,000. From 2027-28 $810 is by design what a
$45,000 salary's 12% earns, so there is nearly always room below it.

The flag's amount is the super trail's. The cushion trail puts the extra amount into super only once
its cushion is full, so its amount for a year is the same or less, and the note says so when a
cushion is entered.

**What the flag leaves out.** The payment arrives after the year ends and would then earn the super
return; the amount the flag carries is one year's, in that year's dollars, with no earnings on it.

**Also decided by the owner on 2026-10-13, at step 2c's approval:** the page's "rules last checked"
date is the earliest of the rules' own dates, the day by which every rule had been checked. The
offset's rule is dated 2026-11-02 and the page still reads 11 October 2026; the rules table shows
each rule's own day.

### Open questions

1. **The cap's step size in the law. Closed by step 2 on 2026-10-11:** $2,500, rounded down
   (s 960-285 of the Income Tax Assessment Act 1997; "The cap's indexation in the Act", above).
   What it leaves open is there too: the figure before rounding behind today's $32,500, and the
   rounding of the employer's ceiling.
2. **Medicare levy thresholds for 2026-27.** Not on the ATO's page on 2026-10-11. The withholding
   schedule that started on 1 July 2026 uses the 2025-26 pair.
3. **The date the 2% levy and the 15% contributions tax took effect.** Neither page gives one.
   Both are current; neither date is needed by the calculator.
4. **Tax on accumulation earnings** rests on Moneysmart's "up to 15%" (read as a summary, not word for word). Earlier research holds the ATO source, opened
   2026-09-24. No ATO page stating it was opened today.
5. **Whether a threshold with no indexation rule may be grown anyway.** RG 276.194 calls growing
   "some factors" with wage inflation reasonable and names the age pension's thresholds. It does
   not name income tax thresholds. This register records both paragraphs and does not settle it.

### Blocked links

| URL | What happened | Outcome |
|---|---|---|
| Every `ato.gov.au` page | HTTP 403 to an automated fetch, as in the TTR book's research | Read in a browser |
| https://classic.austlii.edu.au/au/legis/cth/consol_act/itra1986174/sch7.html | The same | Read in a browser |
| https://www.legislation.gov.au/F2022L00895/latest/text | A script-only shell | The compilation's epub HTML address was fetched directly (section "ASIC Instrument 2022/603") |
| https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s960.285.html and s291.20.html (step 2) | HTTP 403 to an automated fetch | Read in a browser, with sections 960-265 and 960-280 |
| The two ATO pages and the AustLII sections for the low income super tax offset (step 2c) | HTTP 403 to an automated fetch; AustLII showed a short browser check before each page on 2026-11-02, which cleared on its own | Read in a browser |
| https://www.legislation.gov.au/C2026A00008/asmade/text and C2004A01195/latest/text (step 2c) | The text sits in a script | Read in a browser; saved from the Register's Word file (2026 Act) and epub HTML (2003 Act), fetched directly |
| https://www.aph.gov.au/Parliamentary_Business/Bills_Legislation/Bills_Search_Results/Result?bId=r7437 (step 2c) | HTTP 403 to an automated fetch; a maintenance page on 2026-11-02 | Read in a browser on 2026-10-13. The Act's own text gives the same number and assent date |

None is left unread.

### Sources

Only pages that were opened, all on 2026-10-11. Primary unless marked.

- ATO, Tax rates – Australian resident, last updated 13 August 2026.
  https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents
- ATO, Contributions caps, last updated 11 September 2026.
  https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/contributions-caps
- ATO, Super guarantee, last updated 17 April 2026.
  https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/super-guarantee
- ATO, Payments from super, last updated 16 September 2026.
  https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/payments-from-super
- ATO, Division 293 tax on concessional contributions by high-income earners, last updated 24
  August 2026.
  https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/growing-and-keeping-track-of-your-super/caps-limits-and-tax-on-super-contributions/division-293-tax-on-concessional-contributions-by-high-income-earners
- ATO, Salary sacrificing super, last updated 21 April 2026.
  https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/growing-and-keeping-track-of-your-super/how-to-save-more-in-your-super/salary-sacrificing-super
- ATO, Conditions of release, last updated 13 October 2025.
  https://www.ato.gov.au/tax-and-super-professionals/for-superannuation-professionals/apra-regulated-funds/paying-benefits/releasing-benefits/conditions-of-release
- ATO, Transition to retirement, last updated 5 June 2026.
  https://www.ato.gov.au/individuals-and-families/jobs-and-employment-types/working-as-an-employee/leaving-the-workforce/transition-to-retirement
- ATO, Transition to retirement income streams (TRIS), last updated 2 April 2025 (written for
  trustees of self-managed funds).
  https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/self-managed-super-funds-smsf/paying-smsf-benefits/income-stream-pension-rules-and-payments/transition-to-retirement-income-streams
- ATO, Medicare levy reduction for low-income earners, last updated 30 June 2026.
  https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners
- ATO, Low income tax offset, last updated 8 June 2026.
  https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/low-income-tax-offset
- Income Tax Rates Act 1986, Schedule 7, Part I (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itra1986174/sch7.html
- Income Tax Assessment Act 1997, sections 291-20, 960-265, 960-280 and 960-285 (AustLII), opened
  by step 2.
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s291.20.html ,
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s960.265.html ,
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s960.280.html and
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s960.285.html
- Moneysmart (ASIC), Superannuation calculator, last updated 2 July 2026, "Assumptions".
  https://moneysmart.gov.au/how-super-works/superannuation-calculator
- Moneysmart (ASIC), Tax and super, last updated 29 September 2026.
  https://moneysmart.gov.au/how-super-works/tax-and-super
- ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603,
  compilation No. 1.
  https://www.legislation.gov.au/F2022L00895/2024-09-11/2024-09-11/text/original/epub/OEBPS/document_1/document_1.html
- ASIC, Regulatory Guide 276, issued 13 September 2024, paragraphs RG 276.188 to 276.199, read
  from the copy saved on 2026-10-10. ASIC's page for the guide, opened 2026-10-11, still links to that file.
  https://www.asic.gov.au/regulatory-resources/find-a-document/regulatory-guides/rg-276-superannuation-forecasts-calculators-and-retirement-estimates/

Opened by step 2c for the low income super tax offset, on 2026-10-13 and again on 2026-11-02:

- ATO, Low income super tax offset, last updated 2 August 2023 (QC26138). It does not mention the
  change from 1 July 2027.
  https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/growing-and-keeping-track-of-your-super/how-to-save-more-in-your-super/government-super-contributions/low-income-super-tax-offset
- ATO, new legislation, Low Income Superannuation Tax Offset (LISTO), last updated 17 March 2026
  (QC105616).
  https://www.ato.gov.au/about-ato/new-legislation/in-detail/superannuation/low-income-superannuation-tax-offset-listo
- Parliament of Australia, Treasury Laws Amendment (Building a Stronger and Fairer Super System)
  Bill 2026 (2026-10-13 only).
  https://www.aph.gov.au/Parliamentary_Business/Bills_Legislation/Bills_Search_Results/Result?bId=r7437
- Treasury Laws Amendment (Building a Stronger and Fairer Super System) Act 2026, No. 8 of 2026, as
  made: section 2 and Schedule 4.
  https://www.legislation.gov.au/C2026A00008/asmade/text
- Superannuation (Government Co-contribution for Low Income Earners) Act 2003, compilation No. 28
  (1 July 2018, the latest on the Register): Part 2A and sections 6, 13, 15 and 17.
  https://www.legislation.gov.au/C2004A01195/latest/text
- A New Tax System (Family Assistance) Act 1999, Schedule 3, clause 2 (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/antsaa1999357/sch3.html
- Income Tax Assessment Act 1997, s 995-1, two definitions (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itaa1997240/s995.1.html
- Taxation Administration Act 1953, Schedule 1, s 16-182 (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/taa1953269/sch1.html
- Superannuation Guarantee (Administration) Act 1992, s 17A (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/sga1992430/s17a.html
- Income Tax Rates Act 1986, Schedule 7, Part I, opened again (AustLII).
  https://classic.austlii.edu.au/au/legis/cth/consol_act/itra1986174/sch7.html

## Take-home pay and withholding

Worked out 2026-10-11. Every figure below is printed by one script:

```
npx tsx docs/take-home-pay-gap.ts
```

The calculator starts from take-home pay and works back to salary. Take-home pay is salary less
what the employer withholds, and what an employer withholds in a year is not the same number as
the tax worked out when the return is lodged. This section records how the two differ in 2026-27
and how large the difference is. It is written for the engine's plan in step 2.

### How an employer works out what to withhold

The ATO's Schedule 1, "Statement of formulas for calculating amounts to be withheld", published
17 June 2026: "This schedule applies to payments made from 1 July 2026." For an employee who has
claimed the tax-free threshold it is Scale 2:

| Weekly earnings (x) less than | a | b |
|---|---|---|
| $362 | - | - |
| $538 | 0.1500 | 54.3462 |
| $673 | 0.2500 | 108.2135 |
| $721 | 0.1700 | 54.3473 |
| $865 | 0.1790 | 60.8377 |
| $1,282 | 0.3227 | 185.1935 |
| $2,596 | 0.3200 | 181.7319 |
| $3,653 | 0.3900 | 363.4627 |
| $3,653 and over | 0.4700 | 655.7704 |

- The weekly amount withheld is `y = ax - b`, where "x is the number of whole dollars in the weekly
  earnings plus 99 cents".
- "Withholding amounts calculated as a result of applying the formulas are rounded to the nearest
  dollar. Values ending in 50 cents are rounded up to the next dollar."
- Fortnightly pay is halved, the cents dropped and 99 cents added; the weekly amount is doubled.
- Monthly pay is multiplied by 3 and divided by 13, the cents dropped and 99 cents added; the
  weekly amount is multiplied by 13, divided by 3 and rounded to the nearest dollar.
- "Scales 1, 2, 4 and 6 incorporate the Medicare levy."

The script's version of Scale 2 gives the ATO's published sample figure for each of the twelve
weekly amounts it was tried on, from $362 a week to $3,653.

### How the two differ

**1. The low income tax offset arrives only at year end.** The ATO: "You don't need to do anything
to claim the LITO except lodge your tax return. We work out the offset after you lodge." The
offset is $700 up to $37,500, $325 at $45,000, $250 at $50,000 and nil from $66,667. Scale 2's
rate between $865 and $1,282 a week ($45,000 to $66,667 a year) is 0.3227, which is 0.27 of a
point above the 30% rate plus the 2% levy. The schedule does not say why.

**2. The Medicare levy's low-income thresholds are built into Scale 2, using the 2025-26
figures.** The schedule: "no Medicare levy is payable by a person whose taxable income for the
year is $28,011 ($538 per week) or less. If the taxable income exceeds $28,011 but is less than
$35,013 ($673 per week), the levy is shaded in at the rate of 10% of the excess over $28,011."
These are the same two figures the ATO's levy page gives for 2025-26. No 2026-27 figures are
published. If they are later set higher, anyone between the thresholds has too much withheld
during 2026-27. At $50,000, $80,000 and $150,000 the thresholds play no part: the full 2% applies.

**3. The schedule works in whole dollars of weekly pay.** Withholding is worked out on a weekly
amount with the cents dropped, and rounded to a dollar. For monthly pay each $1 of weekly
withholding is $4.33 a month, so the amount withheld moves in steps. At $50,000 a year the monthly
amount is $542 for pay of $4,166.67 and $4,167.67, and $546 from $4,168.67. At $80,000 it is
$1,348 across at least six dollars of monthly pay. One take-home figure therefore matches a small
band of salaries, not one.

**4. The constant in each formula is not the year-end constant.** Above $66,667 the year-end sum
is tax plus levy and nothing else, and what is withheld is still $24 to $56 a year more (table
below). The rounding to weekly dollars accounts for part of it. The schedule gives the
coefficients and not their derivation.

### The size of the difference, 2026-27

One job for the whole year, the tax-free threshold claimed, no other income, no deductions, no
salary sacrifice, no study loan. "Year end" is tax on taxable income, less the low income tax
offset, plus the levy.

| Salary | Tax on income | Low income tax offset | Medicare levy | **Year end** | Paid | **Withheld in the year** | Take-home in the year | **Withheld less year end** |
|---|---|---|---|---|---|---|---|---|
| $50,000 | $5,520 | $250 | $1,000 | **$6,270** | Weekly or fortnightly | **$6,500** | $43,500 | **$230** |
| $50,000 | | | | | Monthly | **$6,504** | $43,496 | **$234** |
| $80,000 | $14,520 | $0 | $1,600 | **$16,120** | Weekly or fortnightly | **$16,172** | $63,828 | **$52** |
| $80,000 | | | | | Monthly | **$16,176** | $63,824 | **$56** |
| $150,000 | $36,570 | $0 | $3,000 | **$39,570** | Weekly, fortnightly or monthly | **$39,624** | $110,376 | **$54** |

At all three salaries more is withheld than is owed, and the difference comes back as a refund.

What the $50,000 gap is made of, paid monthly: $6,504 is withheld; tax plus levy before the offset
is $6,520, so withholding is $16 under that; the $250 offset at year end brings the total to $234.
At $80,000 and $150,000 there is no offset, and the whole gap is the $56 and $54.

Other salaries, from the same script: $30,000, $603 (offset $700); $40,000, $509 to $513 (offset
$575); $45,000, $289 to $293 (offset $325); $60,000, $100 to $104 (offset $100); $66,667, $51 to
$55; $100,000, $48 to $52; $135,000, $24 to $28; $190,000, $54; $250,000, $38 to $42.

**In one line:** above $66,667 take-home pay is about $25 to $55 a year lower than salary less
year-end tax. Below $66,667 the gap is larger by roughly the low income tax offset: about $230 at
$50,000 and about $600 at $30,000.

### What these figures leave out

- **A year with 27 fortnightly or 53 weekly pays.** The ATO: "As this schedule is based on 26
  pays, the extra pay may result in insufficient amounts being withheld".
- **Anything on a withholding declaration.** Offsets claimed there reduce withholding
  ("fortnightly – 3.8% of the total amount claimed"). Study and training loans are withheld under
  a separate schedule, Schedule 8, which was not opened. The plan already says the working-back is
  wrong for anyone with a HELP debt (decision D3).
- **Salary sacrifice already in place.** It lowers the pay the schedule is applied to. The
  employer's 12% is worked out on the pay before the sacrifice ("Rules fixed by law", row 6).
- **2027-28.** The schedule read is for payments from 1 July 2026. A schedule for the 14% rate
  from 1 July 2027 is not published.

### Open questions

1. **Why Scale 2's rate is 0.3227 between $865 and $1,282 a week, and why its constants differ
   from the year-end ones.** The pages opened give the coefficients only. The printable schedule
   (NAT 1004, a PDF) was not opened.
2. **Medicare levy thresholds for 2026-27** ("Rules fixed by law", open question 2).
3. **The fortnightly and monthly sample data** on the ATO's page were not copied; the script was
   compared with the weekly column only.

### Blocked links

None. All five pages of the schedule were read in a browser.

### Sources

All opened 2026-10-11. Primary.

- ATO, Schedule 1 – Statement of formulas for calculating amounts to be withheld, published 17
  June 2026: "About this schedule", "Coefficients to use in formulas for withholding from weekly
  payments", "Using a formula", "Working out the weekly earnings" and "Withholding amounts sample
  data".
  https://www.ato.gov.au/tax-rates-and-codes/payg-withholding-schedule-1-statement-of-formulas-for-calculating-amounts-to-be-withheld
- ATO, Low income tax offset; Medicare levy reduction for low-income earners; Tax rates –
  Australian resident; Salary sacrificing super (addresses under "Rules fixed by law").

## Super return

> **The public copy.** Tables of monthly or yearly figures, and each fund's own figures, are not
> published here: their sources' terms need consent. `docs/super-return-presets.ts` rebuilds them from the
> sources in `docs/data-sources.md`.

Worked out 2026-10-11 from research the repo already holds (owner's decision D4: reading, not new
research). Every figure below is printed by one script:

```
npx tsx docs/super-return-presets.ts
```

Returns are per cent a year, after investment fees and tax, for financial years. FY2025 is the
year from 1 July 2024 to 30 June 2025.

Low and high were first worked out on five years in a row, the loan rate's first method. On
2026-10-11 the owner changed them to ten years in a row for both rates (F8 in the plan), kept the
baseline at the 20-year figure (F9) and left all three figures unlifted (F2). The script was
re-run and this section rewritten the same day.

### The figures

| Figure | Value | Unit | Years covered | Method | Class |
|---|---|---|---|---|---|
| Low | **5.8** | Per cent a year | The ten years FY2008 to FY2017 (July 2007 to June 2017): the lowest such run inside the window | The lowest compound average over any ten financial years in a row. 5.761 before rounding | Modelling assumption |
| Baseline | **7.5** | Per cent a year | All 20 years, FY2006 to FY2025 (July 2005 to June 2025) | The compound average of the 20 yearly returns. 7.548 before rounding | Modelling assumption |
| High | **9.5** | Per cent a year | The ten years FY2010 to FY2019 (July 2009 to June 2019): the highest such run inside the window | The highest compound average over any ten financial years in a row. 9.457 before rounding | Modelling assumption |

Each yearly return is the plain average of six options' returns for that year (answer 1). The
yearly series and the six options' own figures are not published here. Each figure is rounded once, at the end, to one
decimal place (halves go up), as the loan-rate figures are.

**These are the figures as the funds published them, and they are the figures on the buttons.**
Three decisions by the owner on 2026-10-11 settle them (the list is under "Decided"): ten years in
a row for low and high (answer 4), the 20-year figure for the baseline although it is above both
forward-looking references (answer 5), and no lift for ASIC's wage rate ("Wage growth and today's
dollars"). The first figures, 0.6 and 11.2 on five years in a row, are row 5 of the alternatives
table. v1 uses the 20 years the repo holds, FY2006 to FY2025, and the page states them (answer 2).

**The method in plain words, for the page:**

> We took the yearly returns that six large super funds published for the investment option most
> of their members are in, for the 20 financial years to June 2025, and averaged the six for each
> year. The returns are after investment fees and tax, and before each fund's administration fee.
> The baseline is the one steady yearly rate that would have turned a dollar into the same amount
> over those 20 years. The low is the same sum for the weakest ten years in a row, and the high
> for the strongest ten years in a row.

### 1. Which funds and options

A harvest of funds' published yearly returns (finished 2026-06-07, not in this repository)
holds yearly returns for 13 funds and 235 of their options. The rule used here: **one option per
fund, the fund's default (MySuper) option, for every fund whose default has a yearly return for
each of the 20 financial years FY2006 to FY2025.** Five funds pass by the harvest's own default
flag (`is_default_mysuper`). The sixth, Australian Retirement Trust, is in by a stated substitute:
its Balanced option, which the harvest does not flag as the default (the first point under the
table). For the other seven funds the default's harvested series starts between FY2013 and
FY2022.

| Fund | Option | Where the harvest took the figures from |
|---|---|---|
| Australian Retirement Trust | Balanced | `https://api.art.com.au/integration/publicweb/v1/investment/product/funds` (unit prices) |
| AustralianSuper | Balanced | `https://www.australiansuper.com/api/graphs/annualrates/graph/download/super` |
| Cbus | Growth (MySuper) | `https://www.cbussuper.com.au/content/dam/cbus/files/governance/crediting-rates/historical-annual-returns-super.pdf` |
| Hostplus | Balanced | `https://hostplus.com.au/content/hostplus-program/home/members/our-products-and-services/investment-options/investment-returns.irm.returnscompare.json` |
| Rest | Growth | `https://prd.apis.rest.com.au/neo-prod-investments-basepath/neo/ws/investments/1.0.0/unitPrices` (unit prices) |
| UniSuper | Balanced | `https://www.unisuper.com.au/api/sitecore/investment/GetInvestmentPerformance` |

Four things about the six, from the harvest's own notes:

- **One of the six is not its fund's default by name.** Australian Retirement Trust's default is
  a lifecycle product whose pools begin in FY2015. Its Balanced option is used because the
  repo's notes record that the default's Balanced pool "has identical investments but different
  unit prices".
- **The names differ and the mix is close.** Two are called "Growth" and four "Balanced".
- **Two series join an earlier fund's.** AustralianSuper's FY2006 figure is from the two funds
  that merged to form it in July 2006. Australian Retirement Trust's whole series is the former
  Sunsuper Balanced option.
- **The figures are before the administration fee, with two exceptions.** Rest's page: returns are
  "after tax on investment income, and investment fees and costs and transaction costs, but before
  the deduction of administration fees". The harvest records that AustralianSuper took its
  percentage administration fee out of the return from 1 April 2020 to 2 September 2022, and Cbus
  up to 31 January 2020. For UniSuper the harvest holds a stand-in description of what the return
  is net of, not the fund's own words.

_(Cut from the public copy: see the note at the top of this section.)_

**No industry-wide yearly figure is in the repo.** Other research
holds industry medians for single years only: FY2025 and FY2026. Its notes say of the two firms
that publish them that their surveys "are analytics, not source data we should redistribute". So the figure here is an average of six named
funds, with a generic label.

**Source and label for each figure** (the instrument, section 7(1)(b): the calculator "does not
advertise or promote a specific financial product"):

| Figure | Source, named exactly | Label for the page |
|---|---|---|
| Low, baseline, high | The plain average, for each financial year, of the six options in the table above, as held in the repo's harvest of 2 and 3 June 2026 | "the average of six large super funds' default investment options" |

### 2. Which years

**The loan-rate figures come from September 2006 to August 2026. The closest the harvest holds is
July 2005 to June 2025.** Every option in the harvest stops at FY2025.

- **Missing: FY2026 (1 July 2025 to 30 June 2026), for all six.** The pages are the six addresses
  in the table in answer 1. The funds have published the year; the harvest was run in early June
  2026, before it ended. The yearly update adds it. Nothing was fetched for this register.
- **The 20 years used start 14 months before the loan window and end 14 months before it.** They
  share 226 of the 240 months.
- **What that does.** The year in the super window and not the loan window, FY2006, was a strong
  one. Without it, the 19 years FY2007 to FY2025 give a baseline of 7.1 (alternatives
  row 15). The low and the high are the same in all
  three.

**Decided (F17 in the plan; it follows from the owner's F9 decision of 2026-10-11): v1 uses the
years the repo holds, FY2006 to FY2025.** The 7.5% is the figure for those 20 years, and the page
states them. The yearly update adds the year to June 2026 once the harvest is re-run, and that
can move the baseline: row 15 shows what one year at the start does.

### 3. Plain average or compound average

Both, for the average of the six:

| Period | Plain average | Compound average | Gap | What $1 became | $1 held flat at the plain average |
|---|---|---|---|---|---|
| All 20 years | 7.829 | 7.548 | 0.28 | $4.29 | $4.52 |
| Low ten years, FY2008 to FY2017 | 6.097 | 5.761 | 0.34 | $1.75 | $1.81 |
| High ten years, FY2010 to FY2019 | 9.537 | 9.457 | 0.08 | $2.47 | $2.49 |

**The compound average goes on the button.** The calculator takes one rate and compounds it every
year. The compound average is the one flat rate that ends where the 20 real years ended: $1
became $4.29. The plain average held flat for 20 years ends at $4.52, about 5% more than
happened, because a fall of 11% followed by a rise of 10% does not get back to where it started.
On the plain average the three figures would be 6.1, 7.8 and 9.5.

**The loan rate is like for like on this point.** The same test on the 240 monthly loan rates:
the plain average is 5.421, and the one flat rate that charges the same compounded interest is
5.421. They differ by 0.0009 of a point, because a loan rate moves by a few tenths from month to
month and a return swings by tens of points from year to year. So the loan rate's plain average and
a compound figure are the same number, and the two baselines measure the same thing.

### 4. Low and high

**Decided by the owner on 2026-10-11 (F8 in the plan): the lowest and highest ten financial years
in a row**, the same run length as the loan rate's low and high, so that the two ranges are made
the same way. This answer was first written for five years in a row, the loan rate's first
method. Those figures, 0.6 and 11.2, are the fourth row below. Candidates on the same 20 years:

| Candidate | Low | High | Width | Before rounding | Where it falls |
|---|---|---|---|---|---|
| Lowest and highest single year | - | - | - | - | Not published here |
| 10th and 90th percentile of years | -2.3 | 16.4 | 18.7 | -2.346, 16.382 | Not a period |
| Lowest and highest 3-year compound average | -2.3 | 13.5 | 15.8 | -2.350, 13.450 | FY2008 to FY2010; FY2013 to FY2015 |
| Lowest and highest 5-year compound average (the first figures) | 0.6 | 11.2 | 10.6 | 0.567, 11.222 | FY2008 to FY2012; FY2013 to FY2017 |
| Lowest and highest 7-year compound average | 4.5 | 10.7 | 6.2 | 4.494, 10.659 | FY2008 to FY2014; FY2013 to FY2019 |
| **Lowest and highest 10-year compound average** | **5.8** | **9.5** | **3.7** | **5.761, 9.457** | **FY2008 to FY2017; FY2010 to FY2019** |
| Lowest and highest 15-year compound average | 6.1 | 8.6 | 2.5 | 6.114, 8.550 | FY2008 to FY2022; FY2011 to FY2025 |

Why ten years in a row:

1. **The run length has to be the same for both rates.** The calculator's grid sets a low and a
   high loan rate against a low and a high super return. If one pair came from five-year runs and
   the other from ten-year runs, the grid would compare a wide swing with a narrow one without
   saying so.
2. **Five years in a row gave a range too wide to offer.** The first figures were 0.6 and 11.2,
   10.6 points apart, where the same method gave the loan rate a range of 3.4. ASIC asks that the
   assumptions behind a range be reasonable, "e.g. based on a realistic range of potential
   outcomes" (RG 276.170), and lists among the steps a provider could take "not showing a range
   if it is very wide" (RG 276.171(e)). A yearly return swings far more than a monthly loan rate,
   so five years is long enough to smooth a loan rate and not long enough to smooth a return: one
   crash set the low.
3. **The first low was far below any long period in the data.** _(Cut from the public copy: see the note at the top of this section.)_
4. **The two ten-year runs can still be named.** The low is the ten years that begin with the
   global financial crisis, July 2007 to June 2017. The high is the ten years that begin two years
   later, July 2009 to June 2019.

**What ten years in a row costs.** Stated as plainly as the reasons:

- **The two runs are mostly the same years.** They share eight of their ten years, FY2010 to
  FY2017. The low run has FY2008 and FY2009 where the high run has FY2018 and
  FY2019. The whole 3.7 points between the two buttons comes from which two
  years are in.
- **Most single years fall outside the range.** The yearly return was at or above 9.5% in 10 of
  the 20 years and at or below 5.8% in 6. Only 4 years fell between the two buttons. A ten-year
  average says nothing about any one year, and the page must not read as if a year's return
  usually lands inside the range.
- **The low no longer shows a poor run.** The five-year low showed a stretch in
  which super fell behind wages. No button shows that now.
- **The range is 3.7 points wide and the loan rate's is 1.9.** On five years in a row the two were
  10.6 and 3.4. The low is 1.7 below the baseline and the high 2.0 above it.
- **The baseline is above both forward-looking references and the low is inside them** (answer
  5). The middle button is not the middle of what the references expect.
- **For comparison, the loan rate on the same run length:** 4.3, 5.4, 6.2 ("Loan rate", answer 5).

**What the page has to say about the range.** These are two scenarios, not a forecast and not
probabilities. In the 20 years the average return was at or below 5.8% in 6 years and at or above
9.5% in 10.

### 5. Why the baseline is, or is not, a fair long-run expectation

ASIC: "Care should be taken using past performance information to support the reasonableness of
assumptions about rates of return" (RG 276.208), and assumptions "may not be reasonable (and may
also be misleading) if they rely simply on past performance figures without any reference to
their relevance to future circumstances" (RG 276.210). Two forward-looking references are set
beside the 20-year figure. ASIC names both kinds as a basis: "the investment earnings objectives
... for specific financial products" (RG 276.127), and "the assumptions used in superannuation
calculators provided by ASIC (e.g. on ASIC's Moneysmart website)" (RG 276.204(b)).

**Reference 1: Moneysmart's superannuation calculator.** Re-opened 2026-10-11; the page was last
updated 2 July 2026. Its default returns, which "are net of tax and net of investment fees":

For a Balanced option it assumes 6.1% a year, and for High Growth 6.8%.

"Investment return expectations are based on actuarial firm Willis Towers Watson Global Asset
Model outlook as at June 2026." The page does not say what share of growth assets each of its
option names stands for. Balanced is its default. Its inflation defaults are 2.5% for prices and
"A further 1.2% each year due to the cost of rising community living standards", which together
are ASIC's 3.7%.

**Reference 2: the funds' own return targets.** The repo's research holds a target for three of
the six options and for one more large fund's default. It holds none for AustralianSuper's
Balanced, Cbus's Growth (MySuper) or Rest's Growth. None was re-opened today.

_(Cut from the public copy: see the note at the top of this section.)_

At ASIC's 2.5% inflation the four targets are 5.6 to 6.5 a year.

_(Cut from the public copy: see the note at the top of this section.)_

**What this register does not do.** It does not replace the 20-year figure with a reference.
Decision D4 asks for the figure from the repo's research with how it was worked out, and that is
what is above.

**Decided by the owner on 2026-10-11 (F9 in the plan): the baseline stays 7.5%, the figure the 20
years gave.** The reason recorded with the decision: both baselines are then the same kind of
number from the same years. Whether a past figure above both references can go on a button was
this section's first open question. The owner's answer is to offer it, with the references stated
beside it.

**What the page's drawer owes in return.** The list is the plan's (F9). The drawer's wording is
step 3a's work and is not written here.

- It names the forward-looking figures beside the 7.5%: Moneysmart's 6.1% for Balanced and 6.8%
  for High Growth, and the funds' own targets of 5.6% to 6.5%.
- It says in plain words that those figures put the super return and the loan rate much closer
  together than the past 20 years did.
- It says that the low button, 5.8%, sits inside that forward-looking range.
- The label stays "six large super funds". The six are funds whose default option has a 20-year
  record (answer 1), and a set chosen for long records may read higher than super as a whole.

**What the decision costs.** The figure on the baseline button is 1.4 points above the return
ASIC's own calculator assumes for a Balanced option and 1.0 to 1.9 above the four targets. RG
276.208 and 276.210, quoted at the top of this answer, are about a past figure offered without
its relevance to the future. The decision meets them with words beside the figure, not with a
lower figure, so the drawer's explanation carries the weight.

### 6. Reuse of the funds' figures

Read: each fund's website terms, on 2026-10-11.
This is a reading of those pages by the register's author, not legal advice.

| Source | What its own page says | Yearly figures in a chart on the page, and in a public MIT repository |
|---|---|---|
| AustralianSuper | "you may not use, copy, reproduce, store, alter, distribute or transmit in any way the information and material provided without our prior express written consent", other than "as permitted under the Copyright Act 1968" (read from the Wayback Machine's copy of 3 October 2026; the live site was down) | **Not without written consent** |
| Cbus | "you must not copy, reproduce, distribute, publish, sell or modify the information in any way without our prior written consent" | **Not without written consent** |
| Rest | "You must not modify, copy, reproduce, republish, frame, upload to a third party, transmit, communicate or distribute in any way the Site or any of its Content without the Trustee's prior written consent, unless expressly permitted by these Terms of Use or the Copyright Act" | **Not without written consent** |
| UniSuper | "You agree not to reproduce, frame, transmit, broadcast, adapt, distribute, modify, reverse assemble or reverse compile this website, or any of its component parts" | **Not on these terms** |
| Hostplus | No terms of use found. The disclaimer page has no words on reuse. Footer: "© 2026 Hostplus. All rights reserved." | **No permission is given.** Not settled |
| Australian Retirement Trust | No terms of use found. The disclaimer page has no words on reuse. Footer: "© Australian Retirement Trust. All rights reserved." | **No permission is given.** Not settled |
| Chant West (one figure, compared in research not in this repository) | "no Website Content may be reproduced, adapted, uploaded to a third party, linked to, framed, presented in public, distributed or transmitted in any form by any process, without the specific written consent of Chant West" (read through WebFetch) | **Not without written consent** |
| Moneysmart (the six default returns in answer 5) | Not read: the copyright address tried returned "404 Not Found" | Not settled |

**What that means for this public MIT repository.**

- **Not in question:** the script, which is our own code, and the six addresses the figures came
  from.
- An MIT licence on the repository cannot cover the funds' figures.
- **This is the same question as F1 in the plan**, with six owners in place of one. The position
  that needs nobody's consent is a public repository that carries the script and the addresses
  and leaves out the extract. Whether three figures worked out from the six funds' returns can be
  shown without consent is open question 4.

### Alternatives table

_(Cut from the public copy: see the note at the top of this section.)_

### Decided

1. **Low and high are the lowest and highest ten years in a row, for both rates** (this was open
   question 2). Owner, 2026-10-11. F8. Here that is 5.8 and 9.5. The first figures, 0.6 and 11.2
   on five years in a row, are row 5 of the alternatives table. What the change costs is in
   answer 4.
2. **The baseline stays 7.5%, the figure the 20 years gave** (this was open question 1). Owner,
   2026-10-11. F9. What the drawer owes in return is in answer 5.
3. **None of the three figures is lifted for ASIC's 3.7% wage growth.** Owner, 2026-10-11. F2. The
   lifted figures, 6.4, 8.2 and 10.1, stay as row 20.
4. **v1 uses the years the repo holds, FY2006 to FY2025, and the page states them** (this was open
   question 3). F17. It follows from the F9 decision, and the owner was told on 2026-10-11. The
   yearly update adds the year to June 2026 once the harvest is re-run. Re-running the harvest belongs to other work.

### Open questions

The numbers are the ones the questions had before 2026-10-11, because other parts of this
register refer to them.

1. Moved to "Decided", item 2.
2. Moved to "Decided", item 1.
3. Moved to "Decided", item 4.
4. **Consent.** Four funds' terms forbid reproduction without written consent, and two publish no
   terms beyond "All rights reserved". Whether an average of the six, and three figures worked
   out from it, can be published without asking is not settled by the pages read. It joins F1 in
   the plan.
   **Decided by the owner, 2026-11-28 (plan F115), as for F1:** the public repository carries the
   script, the six addresses and the three preset figures (5.8%, 7.5%, 9.5%), which are a summary
   worked out here with no fund's own number in them. It leaves out
   the yearly extract and the series worked out from it (`docs/data-sources.md`). If the page shows anything
   drawn from the 20-year history, the release session reports it for the owner's decision. The
   owner's own reading, with no lawyer (the owner's choice).
   The page's panel gives counts and two rounded single years from the six-fund yearly averages;
   the owner's reading (2026-11-29) is that these are our own summary, like the presets, and they
   stay.
5. **The administration fee is not in the figure.** Decision D4 describes the return as "after
   fees and tax". These figures are after investment fees and tax and before each fund's
   administration fee, except for parts of two series (answer 1). Moneysmart's defaults are on the
   same footing ("net of tax and net of investment fees") and it charges $59 a year plus 0.11%
   separately. The page's wording has to say which fees are in.
6. **Three of the six options have no return target in the repo** (AustralianSuper, Cbus, Rest),
   and the three it has were recorded between May and September 2026 and not re-opened. The
   targets were found under different wordings and periods (10 years, 20 years).
7. **UniSuper's "net of" wording in the harvest is a stand-in**, marked preliminary in the harvest
   itself. The saved dashboard and the book's research describe the fund's returns; the harvested
   series was not re-checked against them here.
8. **What "Balanced" means on Moneysmart.** The page gives six option names and no share of growth
   assets for any of them, so which of its rows matches a 70 to 77% growth option is not stated.

### Blocked links

| URL | What happened | Outcome |
|---|---|---|
| https://www.australiansuper.com/ and https://www.australiansuper.com/terms-of-use-and-disclaimer | "Scheduled Maintenance", "Sorry, our website is not available right now", in a browser on 2026-10-11 | Read from the Wayback Machine in Chrome: https://web.archive.org/web/20261003033905/https://www.australiansuper.com/terms-of-use-and-disclaimer (captured 3 October 2026) |
| https://www.unisuper.com.au/terms-of-use | "Page not found" | The site's own link was followed: https://www.unisuper.com.au/about-us/terms-and-conditions |
| https://moneysmart.gov.au/copyright | HTTP 404. A guessed address | Not pursued. Open: Moneysmart's reuse terms were not read |
| https://archive.org/wayback/available | "429 Too Many Requests" to an automated fetch | Not needed: the snapshot was opened in a browser |

No return figure was fetched from any site. Nothing needed is left unread except Moneysmart's
reuse terms.

### Sources

Other research, not in this repository: a harvest of the funds' published yearly returns
(collected 2 and 3 June 2026 from the addresses in answer 1), and notes on the funds' targets
and on industry medians.

Pages opened 2026-10-11:

- Moneysmart (ASIC), Superannuation calculator, last updated 2 July 2026. Primary.
  https://moneysmart.gov.au/how-super-works/superannuation-calculator
- Cbus, Website terms and conditions. https://www.cbussuper.com.au/terms/website-terms-and-conditions
- Rest, Terms and Conditions.
  https://rest.com.au/why-rest/about-rest/fund-details/terms-and-conditions
- UniSuper, Website terms and conditions. https://www.unisuper.com.au/about-us/terms-and-conditions
- Hostplus, Disclaimer. https://hostplus.com.au/about-us/legals/disclaimer
- Australian Retirement Trust, Disclaimer and disclosures, and Disclaimer.
  https://www.australianretirementtrust.com.au/disclaimers-and-disclosures/disclaimer
- AustralianSuper, Terms of Use and Disclaimer, Wayback Machine capture of 3 October 2026.
  https://web.archive.org/web/20261003033905/https://www.australiansuper.com/terms-of-use-and-disclaimer
- Chant West, Terms Of Use. https://www.chantwest.com.au/terms-of-use/
- ASIC, Regulatory Guide 276, paragraphs RG 276.124 to 276.127, 276.166 to 276.172 and 276.201 to
  276.212, read from the copy saved on 2026-10-10.

## Wage growth and today's dollars

> **The public copy.** Tables of monthly or yearly figures, and each fund's own figures, are not
> published here: their sources' terms need consent. `docs/super-return-presets.ts` rebuilds them from the
> sources in `docs/data-sources.md`.

### ASIC's two rates

The instrument, section 4, "present value", as it stands in compilation No. 1:

- For an amount before the retirement age, the amount is divided by (1 + r) for each year. r is
  0.037 "if this formula is used on or after 1 January 2025", or "such other assumed rate
  (expressed as a decimal fraction) as is inputted by the person". The instrument's note: the figure "assumes an inflation rate of 3.7% per year (which reflects the
  long-term forecast of nominal wage growth in the Government's 2023 Intergenerational Report)".
- For an amount on or after the retirement age, the years after that age are divided by (1 + s),
  where "s is 0.025 or such other assumed inflation rate ... as is inputted by the person". The
  note: "an inflation rate of 2.5% per year (being the mid-point of the Reserve Bank of
  Australia's target range for consumer price inflation)".

So the 3.7% is ASIC's figure for the years up to the visitor's target age, and the visitor can
change it. The plan uses the same figure to grow the salary, which RG 276.194 calls reasonable:
"it is reasonable to assume by default that superannuation contributions will grow at a 3.7% p.a.
rate of wage inflation". Moneysmart's calculator reaches the same total as "2.5% each year due to
the rising cost of living" and "A further 1.2% each year due to the cost of rising community
living standards".

Both are in "Rules fixed by law", rows 26 and 27.

### What wages and prices did in the years the two rates come from

_(Cut from the public copy: see the note at the top of this section.)_

### The six figures, both ways

RG 276.207: "if a provider's reasonable assumption of long-term nominal investment earnings is 7%
in the context of an assumed wage inflation rate of 3%, we think it would be reasonable for the
provider to apply a default nominal investment earnings rate of 7.7% in a forecast that uses the
default inflation rate of 3.7% in the accumulation phase." The paragraph is about investment
earnings. It calls the adjustment reasonable and does not require it.

"Lifted" adds, to each of a rate's three figures, 3.7 less the wage growth recorded over that
rate's own 20 years.

| | Low | Baseline | High | Before rounding |
|---|---|---|---|---|
| **Loan rate, as published: on the buttons** | 4.3 | 5.4 | 6.2 | 4.258, 5.421, 6.189 |
| **Super return, as published: on the buttons** | 5.8 | 7.5 | 9.5 | 5.761, 7.548, 9.457 |

_(Cut from the public copy: see the note at the top of this section.)_

**Decided by the owner on 2026-10-11 (F2 in the plan): neither rate is lifted.** The six buttons
show the figures as published.

**What the page owes in return** (the plan's F2 row; the wording is step 3a's work): each drawer
says in plain words that in the years its figures come from, wages grew about 3% a year and not the 3.7% the tool uses by default, and
that the visitor can change the wage-growth figure.

### Amounts after the target age

The instrument's formula changes at the retirement age. An amount that falls after it is brought
back at s, 2.5% a year by default, for the years after that age, and at r for the years before.
The plan's headline figures are at the target age, where only r applies. The transition-to-
retirement draws go on after the target age (in one worked example, for more than four
years), so a dollar figure dated after the target age falls under the second formula. Both r and
s can be replaced by a rate the visitor enters.

### Decided

1. **As published, for both rates: neither is lifted** (this was open question 1). Owner,
   2026-10-11. F2.
2. **One lift or two** (this was open question 2). The page needs neither, because nothing is
   lifted. It follows from F2, 2026-10-11. The windows differ by 14 months, and the gap goes away once FY2026 is in the super
   series.

### Open questions

The numbers are the ones the questions had before 2026-10-11.

1. Moved to "Decided", item 1.
2. Moved to "Decided", item 2.
3. **Which rate brings back an amount dated after the target age,** and whether the page shows
   one. The plan says results are in today's dollars at 3.7% and does not mention s.
4. **The ABS's conditions for reusing its wage and price series** were not read (F6 in the plan).
   This section uses four averages worked out from them.

### Blocked links

None.

### Sources

- ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603,
  compilation No. 1, section 4. Opened 2026-10-11.
  https://www.legislation.gov.au/F2022L00895/2024-09-11/2024-09-11/text/original/epub/OEBPS/document_1/document_1.html
- ASIC, Regulatory Guide 276, paragraphs RG 276.188 to 276.197 and 276.205 to 276.207, read from
  the copy saved on 2026-10-10.
- Moneysmart (ASIC), Superannuation calculator, "Assumptions". Opened 2026-10-11.
  https://moneysmart.gov.au/how-super-works/superannuation-calculator
- RBA, tables H4 and G1, downloaded on 2026-10-11 (`docs/data-sources.md`).
- "Loan rate" in this register, answers 5 and 7 and the alternatives table.

Source: Reserve Bank of Australia 2026.

## ASIC Instrument 2022/603: the current text against the plan

Read 2026-10-11. This is a reading of the instrument by the register's author, not legal advice.

### Which text was read

| | |
|---|---|
| Title | ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603 |
| Register ID | F2022L00895 |
| Compilation | **No. 1** (F2024C00852), compilation date **11 September 2024** |
| Includes amendments up to | ASIC Corporations (Amendment) Instrument 2024/733 (F2024L01117), registered 10 September 2024, commenced 11 September 2024 |
| Status on the Register on 2026-10-11 | "In force" and "Latest version" (the Register's details page) |
| Address read | https://www.legislation.gov.au/F2022L00895/2024-09-11/2024-09-11/text/original/epub/OEBPS/document_1/document_1.html |
| Saved as | copies listed in `docs/data-sources.md`, the whole text |

It was compared with the text as made on 30 June 2022, which the plan was written from
(`docs/trial_trail_sources/asic-instrument-2022-603-as-made-2022-06-30.txt`, in the main working
folder).

### Everything the amendment changed

The compilation's own amendment history (Endnote 4) lists six entries. There has been one amending
instrument.

| Provision | What happened | Does the plan rely on it |
|---|---|---|
| Section 2 (Commencement) | Repealed (Legislation Act 2003, s 48D). The sections are now numbered 1, 3, 4, 5, 6, 7, 8. No other number moved | No |
| Section 4, "present value", paragraph (a) | Replaced. `r` was "0.04 or such other assumed rate". It is now 0.037 "if this formula is used on or after 1 January 2025", with either 0.037 or 0.04 allowed until 31 December 2024 | **Yes** |
| Section 4, "present value", paragraph (b) | Replaced in the same way for `r`. The words "for the purpose of the period between the present date and the assumed retirement age" no longer follow it. `s` is still 0.025 | **Yes** |
| Section 4, definition of "superannuation entity" | Repealed | No |
| Section 4, definition of "superannuation product" | Repealed. The term is still used in the definition of "superannuation calculator" | Indirectly (open question 1) |
| Section 4, definition of "transition to retirement income stream" | Amended: "regulation 6.01(2)" became "subregulation 6.01(2)" | No |

Sections 5, 6, 7 and 8 are the same in both texts, word for word, except that subsection 6(1) has
lost its "(1)". The two texts were compared word by word by a script as well as by eye: sections
5 to 8 are 1,355 words in one and 1,354 in the other, and the definitions differ only in the
entries above.

### The plan's section 11, row by row

"Same" means the words of the provision are the same in the current text as in the 2022 text.

| Plan's row | Current text | Difference from what the plan says |
|---|---|---|
| Opening paragraph: the exemption is for "a person" who takes reasonable steps | Section 5(1): "A person who provides financial product advice through, or through making available, a superannuation calculator does not have to comply with" the licence requirement in s 911A(1), and, for a licensee, Divisions 2, 3 and 4 of Part 7.7. Section 7(1): the person "must take reasonable steps to ensure the following". Same | None |
| "What was read": "its default wage inflation was 4% then and RG 276 gives 3.7% now. Where the two differ, RG 276 is followed." | The instrument itself now says 0.037 | **The two no longer differ.** The sentence about following RG 276 where they differ has nothing left to cover |
| Definition, Note 1 | "The facility, device, table or other thing will not be a superannuation calculator to the extent that its output goes beyond the numerical result of a calculation and a description of what that result is. For example, an electronic facility will not be a superannuation calculator to the extent that it makes a recommendation about a particular financial product." Same | **Confirmed.** The plan's quotation is exact |
| Definition, Note 2 (the plan's opening paragraph) | "A superannuation calculator may relate to something else (whether or not a financial product) in addition to relating to a superannuation product (e.g. a superannuation calculator may also relate to the age pension)." Same | **Confirmed.** The note's own example is the age pension; the home loan is the plan's example |
| The definition itself (not a row in the plan) | A calculator "does not use information the provider knows about a user unless the information has been inputted by the user". Same | Not in the plan. The design (every field blank, nothing stored) fits it |
| 7(1)(a)(i) | "if the calculator uses a retirement age for the user", it must use "the assumed retirement age". "Assumed retirement age": if the person has inputted one, "the greater of: (i) the inputted retirement age; and (ii) if known, the preservation age for the person". If not: 67 where the person is under 67 or their age is not known; their current age where they are known to have a product in the retirement phase; their next birthday where they are 67 or over. Same | The plan's "or 67 if the user enters none" is the main case of three. No effect: the visitor types the age |
| 7(1)(a)(ii) | "if the calculator uses a period over which a superannuation account of the user is drawn down", it must use "the assumed drawdown period or a drawdown period inputted by the user". Same | None in the words. The plan's reason for "not required here" rests on RG 276.142 to 276.149, which was not re-read |
| 7(1)(b) | "the superannuation calculator does not advertise or promote a specific financial product". Same | None. The plan's quotation is exact |
| 7(1)(d) | The user can "input or change any and all of the assumptions that are applied in working out the calculation or estimate relating to a financial product other than ... statutory assumptions and assumptions about the manner in which the balance of the user's superannuation account is drawn down (other than assumptions about the retirement age of the user or the length of the drawdown period)". Note 1: "If the calculator applies any assumptions about the retirement age of the user or the length of the drawdown period, the calculator must enable the user to input or change those assumptions." 7(1)(d)(ii): it "works out or enables the user to work out a calculation or estimate on the basis of the changed assumptions". Same | **The plan gives one of two exceptions.** It says "other than rates fixed by law". The text also excepts assumptions about how the account is drawn down. That matters for the transition-to-retirement draws: the 10% is the most the law allows, and drawing the most, on the start day and each 1 July, is the tool's assumption about how the account is drawn down. It need not be editable, and it is still an assumption to state and explain under (e), (f)(iii) and (g) |
| 7(1)(e) and (g) | (e): the assumptions, "unless inputted or changed by the user, are reasonable for the purpose of working out the calculation or estimate". (g): the calculator "displays to the user (including because of a step taken by the user) or has printed on it an explanation of why the assumptions (unless inputted or changed by the user) are reasonable". Same | None. Both of the plan's quotations are exact. Whether the super baseline meets (e) is "Super return", open question 1 |
| 7(1)(f)(i) to (iii) | Displayed "in the ordinary course of its use": "a clear and prominent statement about the purpose and limitations", "a clear and prominent explanation of the impact of any significant limitation", "a clear and prominent statement of the assumptions". Same | None |
| 7(1)(f)(iv) | "a clear and prominent statement setting out the present value of the calculation or estimate and identifying that the amount is the present value". The formula has three cases: (a) an amount before the assumed retirement age, C ÷ (1+r)^n; (b) an amount on or after that age for a person who has not reached it, C ÷ ((1+r)^a × (1+s)^b); (c) a person already past it, C ÷ (1+s)^b | **Three differences.** (1) The plan says "the 2022 text said 4%" and cites RG 276.188 for 3.7%: the instrument now says 0.037 itself, from 1 January 2025. (2) Its note now cites "the Government's 2023 Intergenerational Report"; the 2022 note cited the 2021 report. (3) The plan describes one formula, dividing by (1 + r) "for each year to the retirement age". An amount dated after the target age falls under case (b), where the years after that age use s, 0.025 by default ("Wage growth and today's dollars") |
| 7(1)(f)(v) | "a clear and prominent statement to the effect that the superannuation calculator or retirement estimate is not intended to be relied on for the purpose of making a decision in relation to a financial product and that users should consider obtaining advice from a financial services licensee before making any financial decisions". Same | None. The plan's quotation is exact |
| 7(1)(h) | "the calculator or estimate does not prevent the user from readily printing or electronically storing the calculation or estimate". Same | None |
| 7(1)(i) | "the person keeps a functioning copy of the superannuation calculator ... for 7 years from when the superannuation calculator or retirement estimate is last made available". Same | None |
| 7(2) (not a row in the plan) | "A statement or explanation required under paragraph (1)(f) or (g) must contain as much detail as a retail client using the superannuation calculator or retirement estimate would reasonably expect to find having regard to the nature of the calculator or estimate." Same | **Not in the plan.** It sets how much the statements in (f) and the explanation in (g) have to say |
| 5(2) | The exemption "does not apply to a person if 30 days have elapsed since the person knew or was reckless with respect to whether there are reasonable grounds to believe that the person has failed, other than in an immaterial respect, to comply with a condition of this instrument without full particulars of the failure having been notified to ASIC (to the extent that the person knows those particulars or would have known them if they had undertaken reasonable enquiries)". Same | **Two points of wording.** The plan says "after the provider knows of a failure": the text is "knew or was reckless with respect to whether there are reasonable grounds to believe". The plan's "of a technical or trivial kind" is RG 276's phrase; the instrument's is "other than in an immaterial respect" |
| RG 276.198 to 276.199 | Not in the instrument. The instrument's related words are the definition of "statutory assumption" | "Rules fixed by law": confirmed for tax rates; the cap is a separate finding there |
| "The instrument repeals itself on 1 July 2027" | Section 8: "This instrument is repealed on 1 July 2027." Same | **Confirmed.** No change to the date |

### What was not checked

- **Instrument 2026/41** ("the relief for other calculators"), which the plan names. Not opened.
- **RG 276 paragraphs outside** 124 to 127, 166 to 172, 188 to 212. The plan cites others (25 to
  28, 39 to 49, 54 to 62, 66 to 68, 141 to 150); they were read for the plan and not again.
- **Whether the instrument is to be remade before 1 July 2027.** ASIC's page for RG 276, opened
  2026-10-11, names the instrument and says nothing about remaking, extending or
  repealing it.

### Open questions

1. **Where "superannuation product" now gets its meaning.** The 2022 text defined it by section
   761A of the Corporations Act. That definition was repealed in 2024 and the instrument no
   longer says where the meaning comes from. The amending instrument (F2024L01117) and its
   explanatory statement were not opened.
2. **The transition-to-retirement draws under 7(1)(a)(ii) and 7(1)(d).** The plan settles that
   the drawdown period is "not required here". The text reads "if the calculator uses a period
   over which a superannuation account of the user is drawn down". The tool shows draws from the
   target age until the loan is cleared, which is a period it works out and does not assume.
   Whether that is "a period over which a superannuation account ... is drawn down" in the
   instrument's sense is a reading this register does not settle.
   **Settled by the owner, 2026-11-28 (plan F114): the condition does not apply.** Since F95
   there is no target age; since F109 the tool shows TTR pension payments from the later of 60 and
   the month after point A, at the 10% maximum on the first day and each 1 July, until the super
   trail's loan is paid off, with what is still owed paid in one payment at 65. (a) The drawdown
   period in 7(1)(a)(ii) is for illustrating an annual income stream in retirement, by default
   67 to 92 (RG 276.142-144); the tool shows no retirement income. (b) The payments are a rate,
   not a period the tool picks: they stop when the loan is paid off. That is an assumption about
   the manner in which the balance is drawn down, which 7(1)(d) excepts from what the user must
   be able to change; it is stated with the result (the paying-off part, the assumptions' "How
   the sums are done" with why the maximum is used, and the limitations). (c) The one payment at
   65 is the law's own limit (from 65 super can be taken in any amount), not a length the tool
   chooses.
   The optional cushion trail (December 2026) uses the same payments on its own loan, from the later
   of 60 and the month after point D, until the money in its offset covers what is left. They are
   the same rate and the same manner of drawdown, so the reading above is applied to them too.
3. **Subsection 6(1) has lost its "(1)"** in the compilation's text. Section 6 is about
   retirement estimates by fund trustees and does not apply to the tool.

### Blocked links

| URL | What happened | Outcome |
|---|---|---|
| https://www.legislation.gov.au/F2022L00895/latest/text | A script-only shell | The Register's details page gave the compilation number and date; the compilation's epub HTML address was then fetched directly, HTTP 200, 80,757 bytes |

The Wayback Machine was not needed.

### Sources

Opened 2026-10-11.

- Federal Register of Legislation, details page for F2022L00895.
  https://www.legislation.gov.au/F2022L00895/latest/details
- ASIC Corporations (Superannuation Calculators and Retirement Estimates) Instrument 2022/603,
  compilation No. 1, 11 September 2024. Primary.
  https://www.legislation.gov.au/F2022L00895/2024-09-11/2024-09-11/text/original/epub/OEBPS/document_1/document_1.html
- The same instrument as made, registered 30 June 2022, from the copy saved on 2026-10-10.
- ASIC, RG 276 Superannuation forecasts: Calculators and retirement estimates, "Issued 13
  September 2024". The page links to
  https://download.asic.gov.au/media/tlbldlxj/rg276-published-13-september-2024-20260402.pdf ,
  the file saved on 2026-10-10.
  https://www.asic.gov.au/regulatory-resources/find-a-document/regulatory-guides/rg-276-superannuation-forecasts-calculators-and-retirement-estimates/
