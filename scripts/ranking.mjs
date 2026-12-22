import assert from 'node:assert/strict'
import {candidates,combinations,pairKey,preferences} from '../src/looks.ts'
const tops=['a','b','c'].map(id=>({id,name:id,category:'Tops',color:'navy'}))
const bottoms=['x','y'].map(id=>({id,category:'Bottoms',color:id==='x'?'cream':'brown'}))
const options=candidates([...tops,...bottoms],3)
const order=votes=>combinations(options,votes).map(pairKey)
const baseline=order({})
assert.equal(new Set(combinations(options,{},6).map(pairKey)).size,6)
assert.equal(order({'c/y':1})[0],'c/y')
assert.notEqual(order({[baseline[0]]:-1})[0],baseline[0])
assert.deepEqual(order({}),baseline)
assert.deepEqual(order({'deleted/x':1}),baseline)
assert.deepEqual(combinations(candidates(tops,0)),[])
console.log('Ranking and reset passed')

const unknown={...tops[0],color:'speckled'}
assert.equal(preferences(options,{})([unknown,bottoms[0]]).color,'')
assert.match(preferences(options,{})([tops[0],bottoms[0]]).color,/contrasts/)
assert.equal(order({'a/x':-1,'a/y':-1}).some(id=>id.startsWith('a/')),false)
assert.equal(combinations(options.slice(0,1),{'a/x':-1}).length,1)
const fitted=candidates([...tops.map(p=>({...p,fit:'Relaxed'})),...bottoms.map(p=>({...p,fit:'Wide'}))],3)
const other=fitted.find(x=>pairKey(x.pieces)==='c/y').pieces
assert.match(preferences(fitted,{'a/x':1,'b/x':1})(other).reason,/fits/)
assert.equal(preferences(fitted,{'a/x':1})(other).reason,'')
assert.match(preferences(fitted,{'c/x':1})(other).reason,/another look/)
assert.equal(preferences(fitted,{})(other).reason,'')

import {wearStats,localDate,dayNumber} from '../src/wear.ts'
assert.equal(localDate(new Date(2026,0,1,0,1)),'2026-01-01')
assert.equal(dayNumber('2026-01-01')-dayNumber('2025-12-31'),1)
const wears=['2025-12-31','2026-01-01'].map(date=>({id:date,date,look:baseline[0]}))
const {stats,recent}=wearStats(wears,'2026-01-01')
assert.equal(stats.get(baseline[0][0]).count,2)
assert.equal(recent.get(baseline[0][0]),1.5)
assert.notEqual(pairKey(combinations(options,{},3,recent)[0]),baseline[0])
assert.equal(wearStats(wears,'2026-01-05').recent.size,0)
assert.equal(wearStats(wears.slice(1),'2026-01-01').recent.size,0)
assert.equal(wearStats([],'2026-01-01').stats.size,0)

import {weatherMatch} from '../src/looks.ts'
const cold={feels:4,wet:false},hot={feels:27,wet:false}
const weatherOptions=candidates([{...tops[0],name:'Pocket tee'},{...tops[1],name:'Sweater'},bottoms[0]],1)
assert.equal(combinations(weatherOptions,{},3,new Map(),cold)[0][0].id,'b')
assert.equal(combinations(weatherOptions,{},3,new Map(),hot)[0][0].id,'a')
assert.equal(weatherMatch([{name:'Sweater',warmth:'Light'}],hot).points,3)
assert.equal(weatherMatch([{name:'Canvas shoes'}],{...hot,wet:true}).points,-2)
assert.equal(weatherMatch([{name:'Unknown'}],hot).points,0)
assert.equal(weatherMatch([{name:'Sweater'}]).points,0)
