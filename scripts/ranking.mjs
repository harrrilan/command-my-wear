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
