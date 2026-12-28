// Reproduce the comparison using a CSV containing Date and BTC_GBP columns.
// Usage: node tests/forecast-backtest.mjs /path/to/daily_bitcoin_prices.csv
import { readFileSync } from 'node:fs';
import { parseCSV, dayNumber } from '../time-machine-engine.js';
import { forecast, FORECAST_PERCENTILES, MIN_SAMPLES } from '../forecast-engine.js';
import assert from 'node:assert/strict';
const file = process.argv[2];
if (!file) throw new Error('Supply the historical price CSV path.');
const { points } = parseCSV(readFileSync(file, 'utf8'));
const snapshot = points.filter(p => p.date <= '2026-12-28');
const cutoff = '2023-01-01';
const result = [];
for (const since of ['2014-01-01','2017-01-01','2020-01-01']) {
  const history = snapshot.filter(p => p.date >= since);
  for (const horizonDays of [30,365,1825]) {
    const scores = {};
    for (let i = horizonDays + MIN_SAMPLES - 1; i + horizonDays < history.length; i += 30) {
      const origin = history[i], outcome = history[i + horizonDays];
      if (dayNumber(outcome.date) - dayNumber(origin.date) !== horizonDays) continue;
      const partition = outcome.date < cutoff ? 'development' : origin.date >= cutoff ? 'holdout' : null;
      if (!partition) continue; // exclude any outcome straddling the split
      const observed = Math.log(outcome.price / origin.price);
      const known = history.slice(0,i+1);
      for (const method of ['historical','balanced']) {
        if (method === 'balanced' && horizonDays > 365) continue;
        const f = forecast(known,{since,horizonDays,method,amount:1,steps:1});
        const q = FORECAST_PERCENTILES.map(p=>Math.log(f.end['p'+p]));
        assert.ok(q.every((x,j)=>j===0 || x>=q[j-1]));
        assert.ok(Math.abs(f.end.rangeShares.reduce((a,b)=>a+b)-1)<1e-10);
        const key = partition + ':' + method;
        const m = scores[key] ??= {n:0,covered:0,score:0,abs:0};
        m.n++;
        m.covered += Number(observed>=q[0] && observed<=q[4]);
        m.score += q.reduce((sum,pred,j)=>{
          const t=FORECAST_PERCENTILES[j]/100;
          return sum+(observed>=pred?t*(observed-pred):(1-t)*(pred-observed));
        },0)/q.length;
        m.abs += Math.abs(observed-q[2]);
      }
    }
    result.push({since,horizonDays,scores:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,{n:v.n,covered:v.covered,coverage:v.covered/v.n,meanQuantileLoss:v.score/v.n,meanAbsLogError:v.abs/v.n}]))});
  }
}
console.log(JSON.stringify({snapshot:snapshot.at(-1).date,cutoff,result},null,2));
