// Where the app runs (SPEC §13). The email-protected address (Cloudflare Pages + Access) needs no
// "jkm" password screen; the old GitHub address keeps working until the data is moved (move.html).
const hn = (typeof location !== 'undefined' && location.hostname) || '';
export const ON_CF = /(^|\.)jkm-csa\.pages\.dev$/i.test(hn);
export const ON_OLD = hn === 'jkm-finance.github.io';
export const NEW_BASE = 'https://jkm-csa.pages.dev/';
// v0.5.2: Area / Regional consolidation is switched off for now (each hotel keeps its data locally). true turns it back on.
export const REGION_ON = false;
export const OLD_ORIGIN = 'https://jkm-finance.github.io';
// Policy PDFs live with the CPA dashboard; each address links to the CPA copy on the same kind of address.
export const GH_CPA = 'https://jkm-finance.github.io/cpa/';
export const CF_CPA = 'https://jkm-cpa.pages.dev/';
