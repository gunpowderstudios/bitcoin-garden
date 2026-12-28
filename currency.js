// GBP-only display; no geolocation, locale detection, FX requests or saved currency preferences.
function money(n){return Number.isFinite(n)?'£'+n.toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';}
function moneyShort(n){return money(n).replace(/\.00$/,'');}
function toGBP(n){return Number(n);}
function currency(){return 'GBP';}
function symbol(){return '£';}
function detectCurrency(){return 'GBP';}
async function initCurrency(){}
export {detectCurrency,initCurrency,money,moneyShort,toGBP,currency,symbol};
