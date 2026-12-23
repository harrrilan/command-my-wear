import type {Garment} from './storage'
import {candidates,combinations,pairKey,weatherMatch,type Votes} from './looks.ts'

export type TripDay={activity:string,feels?:number,wet:boolean,ids:string[]}

export function packingIds(days:TripDay[],pin:string):string[]{
  const ids=new Set(days.flatMap(day=>day.ids))
  if(pin)ids.add(pin)
  return [...ids]
}

function activityScore(item:Garment,activity:string){
  if(activity==='Dinner'&&item.category==='Tops'&&/\b(shirt|oxford|button[- ]down|polo)\b/i.test(item.name)&&!/\bt[- ]?shirt\b/i.test(item.name))return 8
  if(activity==='Dinner'&&/\b(oxfords?|loafers?|blazer|button[- ]down|trousers|polo|dress shirt|chinos)\b/i.test(item.name))return 4
  if(activity==='Walking'&&/\b(sneakers?|trainers?|walking|hiking|running)\b/i.test(item.name))return 4
  if(activity==='Transit'&&(item.fit==='Relaxed'||/\b(joggers|sweats|hoodie|sneakers?|slip[- ]ons?)\b/i.test(item.name)))return 3
  return 0
}

// Pick footwear independently so the same pair can work with multiple outfits.
function choose(items:Garment[],votes:Votes,day:TripDay,index:number,others:TripDay[],pin:string,avoid:string[]=[]){
  const uses=new Map<string,number>()
  for(const other of others)for(const id of other.ids)uses.set(id,(uses.get(id)||0)+1)
  const adjacent=others.filter((_,i)=>i===index-1||i===index+1)
  // Neutral temperature leaves warmth unscored when only rain is known.
  const conditions={feels:day.feels??18,wet:day.wet}
  function utility(item:Garment){
    const count=uses.get(item.id)||0
    const reuse=count||item.id===pin?2:0
    // Encourage a compact bag, then spread repeated wears across more pieces.
    const threshold=item.category==='Tops'?2:item.category==='Bottoms'?3:Infinity
    const match=activityScore(item,day.activity)
    return match+reuse-(match?0:3*Math.max(0,count-threshold+1))
  }
  const footwear=items.filter(item=>item.category==='Shoes')
  const dryOptions=day.wet?footwear.filter(item=>weatherMatch([item],{wet:true,feels:18}).points===0):[]
  const shoes=(dryOptions.length?dryOptions:footwear).sort((a,b)=>utility(b)-utility(a))
  const options=candidates(items.filter(item=>item.category!=='Shoes'),index,conditions)
  if(!options.length)return []
  for(const option of options){
    const [top,bottom]=option.pieces
    const pair=pairKey(option.pieces)
    option.variation+=utility(top)+utility(bottom)
    if(adjacent.some(d=>d.ids.slice(0,2).join('/')===pair))option.variation-=10
    else if(!activityScore(top,day.activity)&&adjacent.some(d=>d.ids[0]===top.id))option.variation-=2
  }
  const alternatives=options.filter(o=>pairKey(o.pieces)!==avoid.slice(0,2).join('/'))
  const [look]=combinations(alternatives.length?alternatives:options,votes,1,new Map(),conditions)
  const ids=look.map(item=>item.id)
  // A single pairing still allows a footwear change.
  const shoe=alternatives.length?shoes[0]:shoes.find(item=>item.id!==avoid[2])??shoes[0]
  if(shoe)ids.push(shoe.id)
  if(conditions.feels<16||day.wet){
    const layerScore=(item:Garment)=>utility(item)+(day.wet&&/\b(rain|waterproof|shell|raincoat)\b/i.test(item.name)?4:0)
    const layers=items.filter(item=>item.category==='Outerwear').sort((a,b)=>layerScore(b)-layerScore(a))
    if(layers.length)ids.push(layers[0].id)
  }
  return ids
}

export function planTrip(items:Garment[],votes:Votes,days:TripDay[],pin:string):TripDay[]{
  const result:TripDay[]=[]
  for(const day of days.slice(0,21)){
    result.push({...day,ids:choose(items,votes,day,result.length,result,pin)})
  }
  return result
}

export function reviseDay(items:Garment[],votes:Votes,days:TripDay[],pin:string,index:number,activity?:string):TripDay[]{
  const next=days.slice(0,21)
  const day=next[index]
  if(day){
    next[index]={...day,activity:activity??day.activity,ids:[]}
    next[index].ids=choose(items,votes,next[index],index,next,pin,activity?[]:day.ids)
  }
  return next
}
