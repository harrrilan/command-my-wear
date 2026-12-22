import {useRef,useState} from 'react'
import {combinations,pairKey,type candidates,type Votes} from './looks'
import {Photo} from './Personal'

type Props={
  options:ReturnType<typeof candidates>
  votes:Votes
  update:(votes:Votes)=>void
  go:(page:string)=>void
}
export function Style({options,votes,update,go}:Props){
  const [index,move]=useState(0)
  const [history,setHistory]=useState<Votes[]>([])
  const [confirming,confirmReset]=useState(false)
  const touch=useRef<{x:number,y:number}|null>(null)
  // Keep the deck stable while votes reorder Today.
  const [deck,setDeck]=useState(()=>nextDeck())
  function nextDeck(){
    const fresh=options.filter(o=>!votes[pairKey(o.pieces)])
    return combinations(fresh.length?fresh:options,{},6)
  }
  const rated=options.filter(o=>votes[pairKey(o.pieces)])
  const likes=rated.filter(o=>votes[pairKey(o.pieces)]===1)
  const parts=deck[index]
  function rate(value:1|-1|0){
    if(!parts)return
    setHistory([...history,votes])
    if(value)update({...votes,[pairKey(parts)]:value})
    move(index+1)
    confirmReset(false)
  }
  function undo(){
    update(history[history.length-1])
    setHistory(history.slice(0,-1))
    move(index-1)
  }
  function forget(next:Votes){
    update(next)
    setHistory([])
    confirmReset(false)
    move(0)
    setDeck(combinations(options.filter(o=>!next[pairKey(o.pieces)]),{},6))
  }
  if(!options.length)return <div className="emptyStyle"><h2>Start with two pieces</h2>
    <p>Add a top and a pair of bottoms to try combinations from your wardrobe.</p>
    <button className="primary" onClick={()=>go('Wardrobe')}>Open wardrobe</button></div>
  return <div className="discovery">
    <section>
      {parts?<article className="styleCard" onTouchStart={e=>{
        const t=e.touches[0]
        touch.current=e.touches.length===1?{x:t.clientX,y:t.clientY}:null
      }} onTouchCancel={()=>touch.current=null} onTouchEnd={e=>{
        const start=touch.current
        touch.current=null
        if(!start)return
        const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y
        if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy))rate(dx>0?1:-1)
      }}>
        <div className="flat">{parts.slice(0,2).map(p=><Photo key={p.id} item={p}/>)}
          <span className="counter">{index+1} / {deck.length}</span>
        </div>
        <h2 aria-live="polite">{parts.slice(0,2).map(p=>p.name||p.category).join(' + ')}</h2>
      </article>:<div className="emptyStyle"><h2>That’s the set.</h2>
        <p>Your choices are reflected in Today.</p>
        <button className="primary" onClick={()=>go('Today')}>See today’s looks</button>
        <button className="link" onClick={()=>{move(0);setHistory([]);setDeck(nextDeck())}}>Review another set</button>
      </div>}
      {parts&&<div className="voteBar">
        <button onClick={()=>rate(-1)}>Pass</button>
        <button onClick={()=>rate(0)}>Skip</button>
        <button className="primary" onClick={()=>rate(1)}>Like</button>
      </div>}
      <div className="guide">Swipe left to pass, right to like. <button className="link" disabled={!history.length} onClick={undo}>Undo</button></div>
    </section>
    <aside>
      <h2>Your preferences</h2>
      <p aria-live="polite">{likes.length} liked · {rated.length-likes.length} passed</p>
      <p>Likes bring a pairing forward and give its pieces a smaller boost in other looks. Passing lowers just that pairing. Skipping leaves your preferences as they are.</p>
      {rated.map(({pieces})=>{
        const key=pairKey(pieces)
        const label=pieces.slice(0,2).map(p=>p.name||p.category).join(' + ')
        return <div className="preference" key={key}><span><em>{votes[key]===1?'Liked':'Passed'}</em>{label}</span>
          <button aria-label={'Forget '+label} onClick={()=>{const next={...votes};delete next[key];forget(next)}}>×</button></div>
      })}
      {!!rated.length&&(confirming?<div className="tools"><button onClick={()=>confirmReset(false)}>Cancel</button><button className="link" onClick={()=>forget({})}>Confirm reset</button></div>:
        <button className="link" onClick={()=>confirmReset(true)}>Reset preferences</button>)}
    </aside>
  </div>
}
