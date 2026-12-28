import test from 'node:test';
import assert from 'node:assert/strict';
import { forecast, forecastQuantiles } from '../forecast-engine.js';
import { movingAverageSeries } from '../price-ranges.js';

test('balanced model shrinks median log growth without reversing quantiles',()=>{
  const full=[0.5,1,2,4,8], recent=[0.25,0.5,1,2,4];
  const q=forecastQuantiles(full,recent,'balanced');
  assert.ok(Math.abs(q[2]-Math.sqrt(Math.sqrt(2)))<1e-12);
  assert.ok(q.every((v,i)=>i===0||v>=q[i-1]));
});

const points=Array.from({length:2400},(_,i)=>({date:new Date(Date.UTC(2017,0,i+1)).toISOString().slice(0,10),price:100*Math.exp(i/1200+.4*Math.sin(i/80))}));
test('homepage model is opt-in and five years is history only (no balanced model)',()=>{
  const opts={since:'2017-01-01',amount:100,horizonDays:1825};
  const a=forecast(points,opts), b=forecast(points,{...opts,method:'balanced'});
  assert.equal(b.model,'history'); assert.equal(a.model,'history');
  assert.deepEqual(a.fan,b.fan);
  assert.deepEqual(a.end,b.end);
  const c=forecast(points,{...opts,horizonDays:365,method:'balanced'});
  assert.equal(c.model,'balanced');
  assert.ok(Math.abs(c.end.rangeShares.reduce((a,b)=>a+b,0)-1)<1e-12);
  const d=forecast(points,{...opts,horizonDays:365,method:'balanced',amount:1000});
  assert.ok(Math.abs(d.end.p50/c.end.p50-10)<1e-12);
});
test('moving average is trailing, not forward-looking',()=>{
  const result=movingAverageSeries(points);
  assert.equal(result.length,points.length-364);
  assert.equal(result[0].x,Date.parse(points[364].date+'T00:00:00Z'));
  assert.ok(Math.abs(result[0].v-points.slice(0,365).reduce((s,p)=>s+p.price,0)/365)<1e-10);
});
