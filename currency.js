// Display currency only: historical BTC price data and simulation maths remain in GBP.
const CODES=['GBP','USD','EUR','CAD','AUD'];
const SYMBOLS={GBP:'£',USD:'$',EUR:'€',CAD:'C$',AUD:'A$'};
const key='bitcoin-garden-currency';
const EURO_ZONES=/^Europe\/(Dublin|Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Helsinki|Athens|Luxembourg|Malta|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Sofia)$/;
const EURO_REGIONS=['IE','FR','DE','ES','IT','NL','BE','AT','PT','FI','GR','LU','MT','SK','SI','EE','LV','LT','HR','BG','CY'];
// Pick a sensible display currency from the browser's time zone, then its language region. Nothing is sent anywhere.
function detectCurrency(tz='',langs=[]){
 if(tz==='Europe/London')return 'GBP';
 if(/^Australia\//.test(tz))return 'AUD';
 if(/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Glace_Bay|Iqaluit|Whitehorse|Yellowknife)$/.test(tz))return 'CAD';
 if(/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.*|Kentucky\/.*|Menominee|Juneau|Adak)$/.test(tz)||tz==='Pacific/Honolulu')return 'USD';
 if(EURO_ZONES.test(tz))return 'EUR';
 for(const l of langs){const r=(String(l).split('-')[1]||'').toUpperCase();
  if(r==='GB'||r==='UK')return 'GBP'; if(r==='US')return 'USD'; if(r==='CA')return 'CAD'; if(r==='AU')return 'AUD'; if(EURO_REGIONS.includes(r))return 'EUR';}
 return 'GBP';
}
let chosen='GBP',rates={GBP:1},error='',auto=false;
try { const saved=localStorage.getItem(key); if(CODES.includes(saved))chosen=saved;
 else { let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{} const d=detectCurrency(tz,(typeof navigator!=='undefined'&&(navigator.languages||[navigator.language]))||[]); if(CODES.includes(d)){chosen=d;auto=d!=='GBP';} } } catch {}
function money(n){if(!Number.isFinite(n))return '—';return new Intl.NumberFormat('en-GB',{style:'currency',currency:currency(),minimumFractionDigits:2,maximumFractionDigits:2}).format(n*rate());}
function moneyShort(n){return money(n).replace(/\.00$/, '');}
function rate(){return Number(rates[chosen])||1;}
function toGBP(n){return Number(n)/rate();}
function currency(){return rates[chosen] ? chosen : 'GBP';}
function symbol(){return SYMBOLS[currency()];}
function setup(){
 for(const id of ['currencySelect']) {
  const select=document.getElementById(id);if(!select)continue;
  select.value=chosen;
  select.addEventListener('change',()=>{try{localStorage.setItem(key,select.value);}catch{} location.reload();});
 }
 document.querySelectorAll('[data-currency-symbol]').forEach(el=>el.textContent=symbol());
 const note=document.getElementById('currencyNote');
 if(note)note.textContent=(auto?'Currency picked from your browser’s location settings; change it any time. ':'')+(chosen==='GBP'?'Base currency: GBP.': 'Converted using a recent GBP exchange rate ('+chosen+'). Historical GBP prices use this same display rate; not historical FX quotes.' + (error?' FX feed unavailable; showing GBP instead.':''));
}
async function initCurrency(){
 if(chosen!=='GBP'){
  try{
   const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6500);
   let response;try{response=await fetch('https://api.frankfurter.dev/v1/latest?base=GBP&symbols=USD,EUR,CAD,AUD',{signal:ac.signal,cache:'no-store'});}finally{clearTimeout(tm);}
   if(!response.ok)throw Error('FX response');
   const data=await response.json();
   if(!Number.isFinite(data?.rates?.[chosen])||data.rates[chosen]<=0)throw Error('FX rate');
   rates={GBP:1,...data.rates};
  }catch{chosen='GBP';auto=false;error='Rates unavailable';}
 }
 setup();
}
export {detectCurrency,initCurrency,money,moneyShort,toGBP,currency,symbol};
