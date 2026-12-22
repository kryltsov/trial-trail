# Trial Trail

Small calculators that run a trial with your own figures and follow the trail to where it ends.
Each one runs in your browser and sends nothing anywhere, and each also comes as a single file you
can open with no internet connection. Made by YEETF (yeetf.com).

The first calculator is Mortgage Offset vs Super.

## How to use it

Nothing needs installing.

**Online:** https://yeetf.com/trialtrail

**Or as a file that works offline:**

1. Go to https://github.com/kryltsov/trial-trail/releases and download the latest release's .html
   file (for example mortgage-vs-super-v1.1.0.html).
2. Open the file in your browser.

## Mortgage Offset vs Super

For an Australian with a home loan and an offset account. It follows one extra amount of pay down
two trails: salary sacrificed into super, or taken as pay and put in the offset. An optional third
trail puts it in the offset up to a cushion you choose, then into super. It shows, month by month and
in today's dollars, how each trail pays off the loan, and what super could pay toward the loan from 60.

It works out tax from your pay with the 2026-27 rules, keeps the extra amount under the
concessional contributions cap with your employer's super counted, and runs the loan a month at a
time. Every rate it assumes (the loan rate, the super return, wage growth and price growth) is
yours to set. For the loan rate and the super return, buttons offer a low, a baseline and a high,
each with how it was worked out.

## Not advice

This calculator is not intended to be relied on for the purpose of making a decision in relation
to a financial product. Users should consider obtaining advice from a financial services licensee
before making any financial decisions.

It gives the numerical result of a calculation under the assumptions you set, and a description of
that result. It names no fund, loan or lender, and it does not tell anyone what to do.

## The rules it relies on

It is a superannuation calculator under ASIC Corporations (Superannuation Calculators and Retirement
Estimates) Instrument 2022/603, which exempts its provider from the licence and advice rules while
its conditions are met. The instrument repeals itself on 1 July 2027. Each 1 July the tax rules,
the cap, the preset rates and the instrument are checked again.

Rules for 2026-27, last checked 11 October 2026. Every figure, with its source, the date it was
checked and how it was worked out, is in [docs/rules-register.md](docs/rules-register.md).

## The offline file

Each release has one file for each calculator, such as mortgage-vs-super-v1.1.0.html, on the
[Releases page](https://github.com/kryltsov/trial-trail/releases). Download it and open it in your
browser. It is designed to work entirely offline and contains no code that
sends your financial inputs to a server. For the most privacy, you can disconnect from the internet
before you open it. [SECURITY.md](SECURITY.md) says how the tests check this.

Releases are never deleted or changed: each one stays a working copy of what was published.

## The nearest existing tool

Savings Mate's Super vs Mortgage Calculator (savingsmate.com.au/tools/super-vs-mortgage) asks a
similar question and is the nearest existing tool we found. On 29 November 2026 we read its page
and ran its own worked example. We did not see its code.

| | Savings Mate | Mortgage Offset vs Super |
|---|---|---|
| What you enter | 5 figures: the extra amount a year, your marginal tax rate, the loan rate, the super return, the years | Take-home pay or salary, month and year of birth, salary sacrifice already in place, the loan still owing and its years left, the extra amount, and 4 rates; a retirement age and an offset cushion if you choose |
| Tax | The marginal rate you type | Worked out from your pay with the 2026-27 rules |
| The contributions cap | Described in a note | The extra amount is held under it, employer super counted |
| The loan | A rate | The balance, years left and repayments, a month at a time |
| The result | One figure, the difference between the two paths after the years you enter, with a breakdown | A chart of two trails, or three with a cushion, month by month, with the month the money built reaches what is owed in each |
| Super from 60 | A note on preservation age | A part of the results gives the payments super could make toward the loan from 60. |
| Dollars | A note: "today's dollars before inflation" | Today's dollars, brought back at the wage-growth figure (ASIC's 3.7% unless you change it) |
| Low, baseline and high | None offered | Offered for the loan rate and the super return |
| Source code | Not published that we saw | Public, MIT, with an offline file |

## Running it yourself

Needs Node 24.

    npm install
    npx playwright install chromium     (once; the offline tests open the file in Chromium)
    npm run build:offline               (writes build-offline/mortgage-vs-super.html)
    npm test                            (or npm run test:engine, test:screen, test:offline)
    npm run check                       (type check)

## Using it in a Svelte site

    npm install github:kryltsov/trial-trail#v1.1.0

The host gives the calculator today's month and five colour names; examples/sveltekit-host is the
smallest working host.

1. `svelte` 5.33 or later, `bits-ui` 2 and `@internationalized/date` (bits-ui's peer).
2. Vite with `@sveltejs/vite-plugin-svelte` (SvelteKit includes it). No Tailwind is needed.
3. `today` as `{ year, month }`, from its own clock in `onMount`. The tool never reads the clock.
4. CSS: `--background`, `--foreground`, `--muted`, `--muted-foreground`, `--border` (each has a
   fallback). Optionally `--tt-super-colour`, `--tt-offset-colour` and `--tt-cushion-colour` for dark mode, and
   the layout values `--tt-header` (fixed header height), `--tt-sticky-top` and `--tt-gutter-right`.
5. Optional props: `privacy` (the host's own line), `title`, `crumb` (a snippet).
6. On paper, hiding its own header and footer.
7. To show the release: `import pkg from 'trial-trail/package.json'` gives `version` and
   `releaseDate` for the page's "release" line and link.
8. A launcher page that shows only the calculator's name and what it is for can import `PAGE_TEXT`
   from `trial-trail/page-text`, which loads none of the calculator.

## Issues and changes

Anyone can open an issue. Changes to the rules and the maths are made by the owner, pull requests
are not merged, and there is no promised reply time. Anyone who wants their own version can fork it
under the MIT licence.

Comments in the code and tests cite the project's design log by step and row (for example
"step 17" or "F61"). The log is not published.

## Licence

MIT, for the code and words in this repository. It does not cover anyone else's data: no RBA, ABS
or super fund data file is included. The scripts in docs/ rebuild the figures from the sources
listed in [docs/data-sources.md](docs/data-sources.md).
