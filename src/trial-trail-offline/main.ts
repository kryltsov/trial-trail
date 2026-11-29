// The offline copy of Mortgage vs Super: one HTML file opened from the visitor's own computer,
// with no server (step 4's plan). This file is the host, as the page file is on the website. It
// does the two things a host has to do:
//
// 1. It reads the month the run starts in, once, from the computer's clock. The tool never reads
//    the clock, so the same figures in the same month always give the same result.
// 2. It tells the tool it is the offline copy, and which release it was built from, so the tool
//    shows the "Local mode" note and its own privacy line.
//
// `vite.offline.config.ts` builds this, the tool and its styles into one file with a security
// policy that refuses every request. Nothing here may send or keep anything.
import { mount } from 'svelte';
import MortgageVsSuper from '../lib/trial-trail/mortgage-vs-super/screen/MortgageVsSuper.svelte';
import type { YearMonth } from '../lib/trial-trail/mortgage-vs-super/types.js';
import './offline.css';

/** Set by the build from `TT_RELEASE`: the release the file was built from, or null. */
declare const __TT_RELEASE__: string | null;

const now = new Date();
const today: YearMonth = { year: now.getFullYear(), month: now.getMonth() + 1 };

const target = document.getElementById('tt-offline');
if (target) mount(MortgageVsSuper, { target, props: { today, local: { release: __TT_RELEASE__ } } });
