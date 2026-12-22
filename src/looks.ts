import type {Garment} from './storage'

export type Votes=Record<string,1|-1>
export const pairKey=(parts:Garment[])=>parts.slice(0,2).map(p=>p.id).join('/')

export function isBottom(x:Garment){
  return x.category==='Bottoms'||(x.category==='Unsorted'&&/\b(pants|jeans|trousers)\b/i.test(x.name))
}

export function candidates(items:Garment[],day:number){
  const bottoms=items.filter(isBottom)
  const tops=items.filter(x=>x.category==='Tops'&&!/\b(jacket|coat)\b/i.test(x.name))
  const shoes=items.filter(x=>x.category==='Shoes')
  return tops.flatMap((top,i)=>bottoms.map((bottom,j)=>{
    const light=(item:Garment)=>/white|cream|ivory|light|beige/i.test(item.color)
    const contrast=!!(top.color&&bottom.color)&&light(top)!==light(bottom)
    const pieces=[top,bottom]
    if(shoes.length) pieces.push(shoes[(day+i+j)%shoes.length])
    return {pieces,score:Number(contrast)*2+((day+i*3+j)%5)/5}
  }))
}

export function combinations(options:ReturnType<typeof candidates>,votes:Votes={},limit=3){
  const affinity=new Map<string,number>()
  for(const {pieces} of options){
    const vote=votes[pairKey(pieces)]
    if(vote===1) for(const item of pieces.slice(0,2)) affinity.set(item.id,(affinity.get(item.id)||0)+1)
  }
  const pool=options.map(({pieces,score})=>{
    const vote=votes[pairKey(pieces)]
    const shared=pieces.slice(0,2).reduce((n,item)=>n+Math.min(2,affinity.get(item.id)||0),0)
    return {pieces,score:score+(vote===1?5:vote===-1?-3:shared*.4)}
  })
  const picks:Garment[][]=[]
  const used=new Set<string>()
  while(pool.length&&picks.length<limit){
    const rank=(x:typeof pool[number])=>x.score+x.pieces.reduce((n,p,i)=>n+(used.has(p.id)?0:i===0?6:i===1?3:1),0)
    pool.sort((a,b)=>rank(b)-rank(a))
    const {pieces}=pool.shift()!
    picks.push(pieces)
    pieces.forEach(p=>used.add(p.id))
  }
  return picks
}
