import assert from 'node:assert/strict'
import {candidates,combinations,pairKey} from '../src/looks.ts'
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
