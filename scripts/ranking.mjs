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

const closet=['a','b','x','y'].map((id,i)=>({id,category:i<2?'Tops':'Bottoms',color:i<2?'navy':'cream',name:id}))
const pairs=candidates(closet,3)
const yesterday={id:'one',date:'2026-12-21',look:'y/shoe/b'}
const history=wearStats([yesterday],'2026-12-22')
const liked={'b/y':1}
const picks=(past,votes=liked)=>combinations(pairs,votes,3,past.recent,undefined,past.pairAge).map(pairKey)
assert.deepEqual(combinations(pairs,liked,3,history.recent).map(pairKey),['b/y','a/x','a/y'])
assert.equal(picks(history)[0],'a/x')
assert.equal(picks(history,{'b/y':1,'a/x':-1}).includes('a/x'),false)
assert.equal(history.pairAge('b','y'),1)
assert.equal(wearStats([{...yesterday,look:'b'},{...yesterday,look:'y'}],'2026-12-22').pairAge('b','y'),undefined)
for(const today of ['2026-12-20','2026-12-21','2026-12-25']){
  assert.equal(picks(wearStats([yesterday],today))[0],'b/y')
}
const only=pairs.slice(-1)
assert.equal(combinations(only,liked,3,history.recent,undefined,history.pairAge).length,1)
assert.equal(preferences(only,liked,history.pairAge)(only[0].pieces).rotation,'Worn together yesterday.')
const taste=preferences(pairs,{'a/x':1,'b/y':1})
assert.match(taste(pairs[1].pieces).reason,/dark tops with light bottoms/)
assert.doesNotMatch(preferences(pairs,liked)(pairs[1].pieces).reason,/dark tops/)
const shoes=[{name:'Suede boots',id:'s',category:'Shoes'},{name:'Rubber boots',id:'r',category:'Shoes'}]
const wet={wet:true,feels:18}
assert.ok(candidates([...closet,...shoes],0,wet).every(x=>x.pieces[2].id==='r'))
assert.equal(candidates([...closet,...shoes],0)[0].pieces[2].id,'s')
assert.equal(weatherMatch(candidates([...closet,shoes[0]],0,wet)[0].pieces,wet).points,-2)
console.log('Recent pairs, learned tones and rain alternatives passed')
