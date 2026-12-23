import { useEffect, useRef, useState } from 'react'
import { Photo, groups } from './Personal'
import type { Garment } from './storage'
import './review.css'

export function Review({items,save,close}:{
  items:Garment[], save:(item:Garment)=>Promise<void>, close:()=>void
}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const pending=useRef(false)
  const touch=useRef<number | undefined>(undefined)
  const [pieces,setPieces]=useState(()=>items.map(item=>({...item,color:item.color||item.suggestion||''})))
  const [index,setIndex]=useState(0)
  const [kept,setKept]=useState(new Set<string>())
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState(false)
  const piece=pieces[index]
  const next=pieces.findIndex((item,i)=>i>index&&!kept.has(item.id))
  const remaining=next<0?pieces.findIndex((item,i)=>i!==index&&!kept.has(item.id)):next

  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])

  function change(fields:Partial<Garment>) {
    setPieces(pieces.map(item=>item===piece?{...piece,...fields}:item))
    if(kept.has(piece.id)){
      const updated=new Set(kept)
      updated.delete(piece.id)
      setKept(updated)
    }
  }
  function show(i:number) {
    setIndex(i)
    setError(false)
    dialog.current?.focus({preventScroll:true})
    dialog.current?.scrollTo(0,0)
  }
  function browse(direction:number) {
    const target=index+direction
    if(!saving&&pieces[target])show(target)
  }
  async function keep(){
    if(pending.current)return
    if(!kept.has(piece.id)){
      pending.current=true
      setSaving(true)
      try{
        await save({...piece,color:piece.color.trim(),name:piece.name.trim()})
        setKept(new Set(kept).add(piece.id))
      }catch{
        setError(true)
        return
      }finally{
        pending.current=false
        setSaving(false)
      }
    }
    if(remaining<0)close()
    else show(remaining)
  }

  return <dialog className="review" ref={dialog} aria-labelledby="reviewTitle"
    onCancel={event=>{event.preventDefault();if(!saving)close()}}
    onKeyDown={event=>{
      if(event.target instanceof HTMLInputElement||event.altKey||event.metaKey||event.ctrlKey)return
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
        event.stopPropagation()
        event.preventDefault()
        browse(event.key==='ArrowRight'?1:-1)
      }
    }}>
    <div className="reviewPhoto"
      onTouchStart={e=>touch.current=e.touches.length===1?e.touches[0].clientX:undefined}
      onTouchCancel={()=>touch.current=undefined}
      onTouchEnd={e=>{
        if(touch.current===undefined)return
        const delta=e.changedTouches[0].clientX-touch.current
        touch.current=undefined
        if(Math.abs(delta)>48)browse(delta<0?1:-1)
      }}>
      <Photo key={piece.id} item={piece}/>
    </div>
    <form onSubmit={event=>{event.preventDefault();void keep()}}>
      <div className="reviewBar">
        {pieces.length>1&&<button type="button" aria-label="Previous piece" disabled={saving||index===0} onClick={()=>browse(-1)}>←</button>}
        <span className="reviewCount" aria-live="polite">{index+1} of {pieces.length}</span>
        {pieces.length>1&&<button type="button" aria-label="Next piece" disabled={saving||index===pieces.length-1} onClick={()=>browse(1)}>→</button>}
        <button type="button" disabled={saving} className="reviewLater" onClick={close}>Finish later</button>
      </div>
      <h2 id="reviewTitle">What is it?</h2>
      <div className="reviewGroups" role="group" aria-label="Category">
        {groups.map(category=><button type="button" key={category} disabled={saving} aria-pressed={piece.category===category}
          onClick={()=>change({category})}>{category}</button>)}
      </div>
      <div className="reviewFields">
        <label>Color<input disabled={saving} placeholder="Optional" value={piece.color} onChange={e=>change({color:e.target.value})}/></label>
        <label>Name<input disabled={saving} placeholder="Optional" value={piece.name} onChange={e=>change({name:e.target.value})}/></label>
      </div>
      {error&&<p role="alert">Couldn’t save these details. Try again.</p>}
      <button className="primary" disabled={saving}>{saving?'Saving…':remaining<0?'Finish':kept.has(piece.id)?'Continue':'Keep & next'}</button>
    </form>
  </dialog>
}
