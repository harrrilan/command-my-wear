import type {Garment} from './storage'

export function isBottom(x:Garment){
  // Only infer a missing category for obvious trouser names. Never change the item.
  return x.category==='Bottoms'||(x.category==='Unsorted'&&/\b(pants|jeans|trousers)\b/i.test(x.name))
}
export function combinations(items:Garment[],day:number){
  const bottoms=items.filter(isBottom)
  const tops=items.filter(x=>x.category==='Tops'&&!/\b(jacket|coat)\b/i.test(x.name))
  const shoes=items.filter(x=>x.category==='Shoes')
  const pool=tops.flatMap((top,i)=>bottoms.map((bottom,j)=>{
    const light=(item:Garment)=>/white|cream|ivory|light|beige/i.test(item.color)
    const contrast=light(top)!==light(bottom)
    const pieces=[top,bottom]
    if(shoes.length) pieces.push(shoes[(day+i+j)%shoes.length])
    return {pieces,score:Number(contrast)*2+((day+i*3+j)%5)/5}
  }))
  const picks:Garment[][]=[]
  const used=new Set<string>()
  while(pool.length&&picks.length<3){
    const rank=(x:typeof pool[number])=>x.score+x.pieces.reduce((n,p,i)=>n+(used.has(p.id)?0:i===0?6:i===1?3:1),0)
    pool.sort((a,b)=>rank(b)-rank(a))
    const {pieces}=pool.shift()!
    picks.push(pieces)
    pieces.forEach(p=>used.add(p.id))
  }
  return picks
}
