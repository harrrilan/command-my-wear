import {Review} from './Review'
import type {RefObject} from 'react'
import {preview} from './preview'
import { Cleanup } from './Cleanup'
import { useEffect, useRef, useState } from 'react'
import { listGarments, saveGarment, deleteGarment, type Garment } from './storage'

export const groups = ['Tops','Bottoms','Shoes','Outerwear','Accessories','One-pieces','Unsorted']

export function Photo({item}:{item:Garment}) {
  const image=useRef<HTMLImageElement>(null)
  const cutout=!item.original&&item.cutout
  const source=cutout||item.photo
  const lighting=cutout?item.lighting:undefined
  useEffect(()=>{
    const el=image.current!
    let url=URL.createObjectURL(source)
    let current=true
    el.src=url
    el.dataset.lighting='Off'
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)||!lighting||lighting==='Off')return
      observer.disconnect()
      el.dataset.lighting='Processing'
      preview(source,lighting).then(blob=>{
        if(!current)return
        URL.revokeObjectURL(url)
        el.src=url=URL.createObjectURL(blob)
        el.dataset.lighting=lighting
      }).catch(()=>{if(current)el.dataset.lighting='Unavailable'})
    })
    if(lighting&&lighting!=='Off')observer.observe(el)
    return ()=>{current=false;observer.disconnect();URL.revokeObjectURL(url)}
  },[source,lighting])
  return <img ref={image} style={{transform:'rotate('+(item.turns||0)*90+'deg)'}} className="personalPhoto" alt={item.name||'Clothing photo'} loading="lazy"/>
}

export function Personal({query,filter,reset,onItems,stats,addRef,auto,setEditing,setBusy,busy}:{addRef:RefObject<HTMLDialogElement|null>,auto:boolean,setEditing:(v:boolean)=>void,busy:boolean,setBusy:(v:boolean)=>void,stats:Map<string,{count:number,last:string}>,onItems:(items:Garment[])=>void,query:string,filter:string,reset:()=>void}) {
  const replacement=useRef<HTMLInputElement>(null)
  const [review,setReview]=useState<Garment[]>()
  const [adjust,setAdjust]=useState(false)
  const [retry,setRetry]=useState(false)
  const [progress,setProgress]=useState(0)
  const editor=useRef<HTMLDialogElement>(null)
  const [items,setItems]=useState<Garment[]>([])
  useEffect(()=>onItems(items),[items,onItems])

  const [message,setMessage]=useState('Opening your wardrobe…')
  const [draft,setDraft]=useState<Garment>()
  const [error,setError]=useState('')
  const [cleaning,setCleaning]=useState(false)
  const [removing,setRemoving]=useState(false)

  useEffect(()=>{
    listGarments().then(rows=>{setItems(rows);setMessage('')})
      .catch(()=>setMessage('Cannot open storage. Allow site data in this browser and reload.'))
      .finally(()=>setBusy(false))
  },[])

  useEffect(()=>setEditing(!!draft||!!review),[draft,review])
  async function validate(file:File){
    if(!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))throw Error()
    const image=new Image()
    image.src=URL.createObjectURL(file)
    try{await image.decode()}finally{URL.revokeObjectURL(image.src)}
  }
  async function replace(file:File){
    if(!draft||busy)return
    setBusy(true)
    try{
      await validate(file)
      setDraft({...draft,photo:file,cutout:undefined,original:false,lighting:undefined,suggestion:undefined,turns:0})
      setError('')
    }catch{setError('Couldn’t open this photo. Try a JPEG.')}
    finally{setBusy(false)}
  }
  async function keep(piece:Garment){
    const item={...piece,needsReview:false}
    await saveGarment(item)
    setItems(old=>old.map(x=>x.id===item.id?item:x))
  }

  async function add(files:File[]) {
    if(!files.length) return
    setBusy(true)
    reset()
    const failures:string[]=[]
    const added:Garment[]=[]
    for(const [i,file] of files.entries()){
      setMessage('Adding photo '+(i+1)+' of '+files.length+'…')
      setProgress(i/files.length)
      try {await validate(file)} catch {
        failures.push(file.name+' could not open. Try a JPEG.')
        continue
      }
      try {
        const item={id:crypto.randomUUID(),photo:file,name:'',color:'',category:'Unsorted',needsReview:true,created:Date.now()}
        await saveGarment(item)
        added.push(item)
        setItems(old=>[item,...old])
      } catch {
        failures.push(file.name+' could not save. Check browser storage and try again.')
      }
    }
    const summary=failures.length?'Saved '+added.length+' of '+files.length+'. '+failures.join(' '):''
    if(auto&&added.length)return processBatch(added,summary)
    setMessage(summary)
    setBusy(false)
  }

  async function processBatch(batch:Garment[],summary=''){
    setBusy(true)
    let failed=0
    let worker:Worker|undefined
    try {
      worker=new Worker(new URL('./cutout.worker.ts',import.meta.url),{type:'module'})
      for(const [i,item] of batch.entries()){
        setProgress((i+0.1)/batch.length)
        setMessage('Finishing photo '+(i+1)+' of '+batch.length+'…')
        const result=await new Promise<{cutout:Blob,suggestion:string}|null>((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error('Timed out')),150000)
          worker!.onmessage=e=>{
            clearTimeout(timer)
            if(e.data==='unavailable')reject(Error('Model unavailable'))
            else resolve(e.data)
          }
          worker!.onerror=()=>{clearTimeout(timer);reject(Error('Worker failed'))}
          worker!.postMessage(item.photo)
        })
        if(!result){failed++;continue}
        const updated={...item,...result,original:false,lighting:'Catalog' as const}
        try {
          await saveGarment(updated)
          setItems(old=>old.map(row=>row.id===item.id?updated:row))
        } catch {failed++}
      }
      setRetry(!!failed)
      setMessage(summary+(failed?' Some photos need another try. Your originals are safe.':''))
    } catch {
      setRetry(true)
      setMessage(summary+' Your originals are safe. Try again when you’re connected.')
    } finally {
      worker?.terminate()
      setBusy(false)
    }
  }
  async function commit(){
    if(!draft||busy) return
    setBusy(true)
    try {
      if(removing){
        await deleteGarment(draft.id)
        setItems(old=>old.filter(x=>x.id!==draft.id))
      } else {
        const item={...draft,name:draft.name.trim(),color:draft.color.trim(),needsReview:false}
        await keep(item)
        if(auto&&item.photo!==items.find(x=>x.id===item.id)?.photo){
          editor.current?.close()
          reset()
          await processBatch([item])
          return
        }
      }
      reset()
      setMessage(removing?'Piece deleted.':'')
      editor.current?.close()
    } catch {
      setError('Could not update browser storage. Check available space and retry.')
    } finally { setBusy(false) }
  }
  const matches=items.filter(x=>(filter==='All'||filter===x.category)&&
    [x.name||'Untitled piece',x.category,x.color].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const pending=matches.filter(item=>!item.cutout)
  const queue=items.filter(item=>item.needsReview).sort((a,b)=>a.created-b.created)
  return <>
    <dialog ref={addRef} className="lens" aria-label="Add pieces">
      <div>
        <button className="close" aria-label="Close" onClick={()=>addRef.current?.close()}>×</button>
        <h2>Add pieces</h2>
        <p>One piece per photo. Leave a little space around the edges.</p>
        {[
          ['Take a photo','M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
          ['Choose from library','M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h2'],
          ['Add multiple photos','M7 3h14v14H7z M3 7v14h14 M10 10h8 M14 6v8']
        ].map(([label,path],i)=><div key={label}>
          <button className="source" onClick={e=>(e.currentTarget.nextElementSibling as HTMLInputElement).click()}>
            <svg width="24" height="24" aria-hidden><path d={path}/></svg>{label}<span aria-hidden>→</span>
          </button>
          <input hidden type="file" accept="image/*" capture={i===0?'environment':undefined} multiple={i===2}
            onChange={e=>{
              const files=Array.from(e.target.files||[])
              e.target.value=''
              addRef.current?.close()
              void add(files)
            }}/>
        </div>)}
      </div>
    </dialog>
    {review&&<Review items={review} save={keep} close={()=>setReview(undefined)}/>}
    <div className="batch" role="status">
      {message&&<span>{message}</span>}
      {busy&&items.length>0?<progress value={progress}/>:!busy&&<>
        {!!pending.length&&<button className="link" onClick={()=>processBatch(pending)}>{retry?'Retry':'Finish photos'}</button>}
        {!!queue.length&&<button className="reviewLink" aria-label="Review pieces" onClick={()=>setReview(queue)}>Review pieces <span>{queue.length}</span> →</button>}
      </>}
    </div>
    {items.length>0&&<>
      {!matches.length&&<p>No personal pieces match. <button className="link" onClick={reset}>Clear filters</button></p>}
      <div className="gallery">{matches.map(item=><button key={item.id} disabled={busy} data-personal onClick={()=>{
        setAdjust(false);setDraft(item);setRemoving(false);setError('');editor.current?.showModal()
      }}>
        <Photo item={item}/><strong>{item.name||(item.category==='Unsorted'?'Untitled piece':item.category)}</strong>
        {[item.name||item.category==='Unsorted'?item.category:'',item.color||item.suggestion].filter(Boolean).join(' · ')}
      </button>)}</div>
    </>}
    <dialog ref={editor} aria-label="Edit piece" onClose={()=>{setDraft(undefined);setCleaning(false)}} onCancel={e=>{if(busy)e.preventDefault()}}>
      {cleaning&&draft?.cutout?<Cleanup source={draft.cutout} finish={blob=>{
        if(blob)setDraft({...draft,cutout:blob,original:false})
        setCleaning(false)
      }}/>:draft&&<form onSubmit={e=>{e.preventDefault();void commit()}}>
        <button type="button" className="close" disabled={busy} aria-label="Close" onClick={()=>editor.current?.close()}>×</button>
        <Photo item={draft}/>
        <p className="feedback">{stats.has(draft.id)?'Wear count · '+stats.get(draft.id)!.count+' · Last worn '+stats.get(draft.id)!.last:'No wears logged yet'}</p>
        {!removing&&<button type="button" className="link adjust" aria-expanded={adjust} disabled={busy} onClick={()=>setAdjust(!adjust)}>Edit photo</button>}
        {adjust&&!removing&&<>
        <div className="tools">
          <input hidden type="file" accept="image/*" ref={replacement} onChange={e=>{
            const file=e.target.files?.[0]
            e.target.value=''
            if(file)void replace(file)
          }}/>
          <button type="button" disabled={busy} onClick={()=>replacement.current?.click()}>Replace photo</button>

          {draft.cutout&&<button type="button" onClick={()=>setDraft({...draft,original:!draft.original})}>{draft.original?'Show cutout':'Show original'}</button>}
          {draft.cutout&&!draft.original&&<button type="button" onClick={()=>setCleaning(true)}>Clean edges</button>}
          <button type="button" onClick={()=>setDraft({...draft,turns:((draft.turns||0)+1)%4})}>Rotate ↻</button>
        </div>
        {draft.cutout&&!draft.original&&!removing&&<fieldset className="lighting">
          <legend>Lighting</legend>
          <div>{(['Off','Natural','Studio','Catalog'] as const).map(mode=>
            <button type="button" key={mode} aria-pressed={(draft.lighting||'Off')===mode}
              onClick={()=>setDraft({...draft,lighting:mode})}>{mode}</button>)}</div>
          <small>Catalog also softens wrinkles. Choose Off for prints or intentional shading.</small>
        </fieldset>}
        </>}
        {removing?<p>Delete this piece and its photo from this browser?</p>:<>
          <label>Name<input placeholder="Untitled piece" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
          <label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
          <label>Color<input value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label>
          {draft.suggestion&&draft.color!==draft.suggestion&&<button className="link" type="button" onClick={()=>setDraft({...draft,color:draft.suggestion!})}>Use suggested color · {draft.suggestion}</button>}
          <details><summary>More details</summary>
          {draft.category==='Tops' &&<label>Warmth<select value={draft.warmth||''} onChange={e=>setDraft({...draft,warmth:e.target.value})}>
            <option value="">Estimate from name</option>
            {['Light','Medium','Warm'].map(w=><option key={w}>{w}</option>)}
          </select></label>}
          <label>Fit<select value={draft.fit||''} onChange={e=>setDraft({...draft,fit:e.target.value})}>
            <option value="">Unspecified</option>
            {['Slim','Regular','Relaxed','Oversized','Wide'].map(f=><option key={f}>{f}</option>)}
          </select></label>
          </details>
        </>}
        {error&&<p role="alert">{error}</p>}
        <div className="action"><button type="button" disabled={busy} onClick={()=>setRemoving(!removing)}>{removing?'Cancel':'Delete'}</button>
      <button className="primary" disabled={busy}>{removing?'Confirm delete':'Save changes'}</button></div>
      </form>}
    </dialog>
  </>
}
