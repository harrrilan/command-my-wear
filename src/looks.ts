import type {Garment} from './storage'

export type Votes=Record<string,1|-1>
export const pairKey=(parts:Garment[])=>parts.slice(0,2).map(p=>p.id).join('/')

export function isBottom(x:Garment){
  return x.category==='Bottoms'||(x.category==='Unsorted'&&/\b(pants|jeans|trousers)\b/i.test(x.name))
}

function tone(color:string){
  if(/\b(light|pale|pastel)\b/i.test(color))return 'light'
  if(/\b(dark|deep)\b/i.test(color))return 'dark'
  if(/\b(white|cream|ivory|ecru|pearl|beige)\b/i.test(color))return 'light'
  if(/\b(navy|black|charcoal|espresso|midnight)\b/i.test(color))return 'dark'
}

function palette(top:Garment,bottom:Garment){
  const a=tone(top.color),b=tone(bottom.color)
  if(a&&b&&a!==b)return {points:2,text:'The '+top.color+' top contrasts with the '+bottom.color+' bottoms.'}
  if(a&&a===b)return {points:1,text:'Both pieces keep the palette '+a+'.'}
  return {points:0,text:''}
}

const rainSensitive=(item:Garment)=>/\b(suede|sandals?|canvas)\b/i.test(item.name)
export function candidates(items:Garment[],day:number,conditions?:Conditions){
  const bottoms=items.filter(isBottom)
  const tops=items.filter(x=>x.category==='Tops'&&!/\b(jacket|coat)\b/i.test(x.name))
  const allShoes=items.filter(x=>x.category==='Shoes')
  const alternatives=conditions?.wet?allShoes.filter(x=>!rainSensitive(x)):[]
  const shoes=alternatives.length?alternatives:allShoes
  return tops.flatMap((top,i)=>bottoms.map((bottom,j)=>{
    const pieces=[top,bottom]
    if(shoes.length) pieces.push(shoes[(day+i+j)%shoes.length])
    return {pieces,variation:((day+i*3+j)%5)/5}
  }))
}

type Options=ReturnType<typeof candidates>
function silhouette([top,bottom]:Garment[]){
  return top.fit&&bottom.fit?top.fit+'/'+bottom.fit:''
}

function tones([top,bottom]:Garment[]){
  const a=tone(top.color),b=tone(bottom.color)
  return a&&b?a+'/'+b:''
}

type PairAge=(top:string,bottom:string)=>number|undefined

// Keep the ranking factors and the words shown in Today together.
export function preferences(options:Options,votes:Votes,pairAge?:PairAge){
  const affinity=new Map<string,number>()
  const fits=new Map<string,number>()
  const palettes=new Map<string,number>()
  for(const {pieces} of options){
    if(votes[pairKey(pieces)]!==1)continue
    for(const item of pieces.slice(0,2)) affinity.set(item.id,(affinity.get(item.id)||0)+1)
    const colors=tones(pieces)
    if(colors)palettes.set(colors,(palettes.get(colors)||0)+1)
    const fit=silhouette(pieces)
    if(fit)fits.set(fit,(fits.get(fit)||0)+1)
  }
  return (pieces:Garment[])=>{
    const vote=votes[pairKey(pieces)]
    const color=palette(pieces[0],pieces[1])
    const shared=pieces.slice(0,2).map(p=>Math.min(2,affinity.get(p.id)||0))
    const familiar=(fits.get(silhouette(pieces))||0)>=2
    const colors=tones(pieces)
    const familiarColors=(palettes.get(colors)||0)>=2
    const age=pairAge?.(pieces[0].id,pieces[1].id)
    const rotation=age===1?'Worn together yesterday.':age?'Worn together '+age+' days ago.':''
    let reason=''
    let points=color.points-(age?2*(4-age):0)
    if(vote===1){
      points+=5
      reason='You liked this pairing'
    }else if(vote===-1){
      reason='You passed on this pairing'
    }else{
      points+=(shared[0]+shared[1])*.4
      if(familiarColors)points+=1
      if(familiar){
        points+=1
        reason='You liked this combination of fits at least twice'
      }else if(familiarColors){
        const [top,bottom]=colors.split('/')
        reason='You often like '+top+' tops with '+bottom+' bottoms'
      }else if(shared[0]||shared[1]){
        reason=shared[0]&&shared[1]?'You liked both pieces in other looks':shared[0]?'You liked this top in another look':'You liked these bottoms in another look'
      }
    }
    return {points,passed:vote===-1,reason,rotation,color:color.text}
  }
}

export function combinations(options:Options,votes:Votes={},limit=3,recent=new Map<string,number>(),conditions?:Conditions,pairAge?:PairAge){
  const assess=preferences(options,votes,pairAge)
  const pool=options.map(({pieces,variation})=>{
    const {points,passed}=assess(pieces)
    const penalty=pieces.slice(0,2).reduce((sum,p)=>sum+(recent.get(p.id)||0),0)
    return {pieces,passed,score:points+variation-penalty+weatherMatch(pieces,conditions).points}
  })
  const picks:Garment[][]=[]
  const used=new Set<string>()
  while(pool.length&&picks.length<limit){
    const rank=(x:typeof pool[number])=>x.score+x.pieces.reduce((n,p,i)=>n+(used.has(p.id)?0:i===0?6:i===1?3:1),0)
    let best=0
    for(let i=1;i<pool.length;i++){
      const a=pool[i],b=pool[best]
      if(a.passed!==b.passed?!a.passed:rank(a)>rank(b))best=i
    }
    const [{pieces}]=pool.splice(best,1)
    picks.push([...pieces])
    pieces.forEach(p=>used.add(p.id))
  }
  return picks
}

export type Conditions={feels:number,wet:boolean}
export function weatherMatch(parts:Garment[],conditions?:Conditions){
  if(!conditions)return {points:0,text:''}
  const cold=conditions.feels<16,hot=conditions.feels>=23
  const top=parts[0]
  const warmth=top.warmth||(/\b(sweater|sweatshirt|hoodie|turtleneck|knit|fleece)\b/i.test(top.name)?'Warm':
    /\b(tee|t-shirt|tank|linen)\b/i.test(top.name)?'Light':'')
  let points=0
  const tips:string[]=[]
  if((cold&&warmth==='Warm')||(hot&&warmth==='Light')){
    points+=3
    tips.push(cold?'A warmer top for the chill.':'A lighter top for the heat.')
  }else if((hot&&warmth==='Warm')||(cold&&warmth==='Light')){
    points-=3
    tips.push(cold?'Add a warm layer over this top.':'This may feel warm outdoors.')
  }
  if(conditions.wet&&parts.some(rainSensitive)){
    points-=2
    tips.push('Consider a wet-weather alternative.')
  }
  return {points,text:tips.join(' ')}
}
