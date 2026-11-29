/**
 * The words no Trial Trail page may show a visitor (the plan, section 11, first row). Under ASIC
 * Instrument 2022/603 a calculator that says which way to go stops being a calculator.
 *
 * Held once, so the tool's own sentences and the launcher page are read against the same list.
 *
 * Step 21 of the simple version (the ASIC check, approved by the owner 2026-11-28):
 * earlier, sooner, ahead and beat, which rank one trail over the other as surely as "better".
 */
export const BARRED = /\b(recommend\w*|should|better|best|wins?|winner|winning|worth it|tax effective|guaranteed?|earlier|sooner|ahead|beat(?:s|en|ing)?)\b/i;

/** An en dash or an em dash. Named by their code points, so this file has neither character in it. */
export const DASHES = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);
