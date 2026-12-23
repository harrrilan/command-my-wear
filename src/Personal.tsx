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

export function Personal({query,filter,reset,onItems,stats,openSync,setBusy,busy}:{openSync:()=>void,busy:boolean,setBusy:(v:boolean)=>void,stats:Map<string,{count:number,last:string}>,onItems:(items:Garment[])=>void,query:string,filter:string,reset:()=>void}) {
  const picker=useRef<HTMLInputElement>(null)
  const editor=useRef<HTMLDialogElement>(null)
  const [items,setItems]=useState<Garment[]>([])
  useEffect(()=>onItems(items),[items,onItems])
  const [auto,setAuto]=useState(()=>localStorage.getItem('autoCatalog')!=='off')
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

  async function add(files:File[]) {
    if(!files.length) return
    setBusy(true)
    reset()
    const failures:string[]=[]
    const added:Garment[]=[]
    for(const [i,file] of files.entries()){
      setMessage('Adding photo '+(i+1)+' of '+files.length+'…')
      const url=URL.createObjectURL(file)
      try {
        if(!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) throw Error()
        const image=new Image()
        image.src=url
        await image.decode()
      } catch {
        failures.push(file.name+' could not open. Try exporting it as JPEG.')
        continue
      } finally { URL.revokeObjectURL(url) }
      try {
        const item={id:crypto.randomUUID(),photo:file,name:'',color:'',category:'Unsorted',created:Date.now()}
        await saveGarment(item)
        added.push(item)
        setItems(old=>[item,...old])
      } catch {
        failures.push(file.name+' could not save. Check browser storage and try again.')
      }
    }
    const summary='Saved '+added.length+' of '+files.length+' in this browser. '+failures.join(' ')
    if(auto&&added.length)return processBatch(added,summary+' ')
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
        setMessage(summary+'Cutting out '+(i+1)+' of '+batch.length+' locally…')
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
      setMessage(summary+(failed?failed+' failed. Originals kept. Check storage and retry.':'Cutouts ready. Open a piece to set its category or change the lighting.'))
    } catch {
      setMessage(summary+'Processing interrupted. Originals kept. Check your connection and use Create cutouts to retry.')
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
        const item={...draft,name:draft.name.trim(),color:draft.color.trim()}
        await saveGarment(item)
        setItems(old=>old.map(x=>x.id===item.id?item:x))
      }
      reset()
      setMessage(removing?'Piece deleted.':'Changes saved in this browser.')
      editor.current?.close()
    } catch {
      setError('Could not update browser storage. Check available space and retry.')
    } finally { setBusy(false) }
  }
  const matches=items.filter(x=>(filter==='All'||filter===x.category)&&
    [x.name||'Untitled piece',x.category,x.color].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const pending=matches.filter(item=>!item.cutout)
  return <>
    <section className="importer">
      <div><h2>My pieces{items.length?' ('+items.length+')':''}</h2>
        <p>One piece per photo. Saved here until you confirm a cloud upload.</p>
        <label className="autoCatalog"><input type="checkbox" checked={auto} disabled={busy} onChange={e=>{
          setAuto(e.target.checked)
          try{localStorage.setItem('autoCatalog',e.target.checked?'on':'off')}catch{ /* Session only. */ }
        }}/>Catalog processing</label>
        <p>Removes backgrounds and softens wrinkles on this device.<br/>
          <a href="https://huggingface.co/briaai/RMBG-1.4" target="_blank" rel="noreferrer">BRIA RMBG 1.4</a> · Personal use · 44 MB on first use</p></div>
      <input hidden ref={picker} type="file" multiple accept="image/*" onChange={e=>{
        const files=Array.from(e.target.files||[])
        e.target.value=''
        void add(files)
      }}/>
      <div className="tools">
      {items.length>0&&<button className="link" disabled={busy} onClick={openSync}>Upload to cloud</button>}
      {!!pending.length&&<button className="link" disabled={busy} onClick={()=>processBatch(pending)}>Create cutouts ({pending.length})</button>}
      <button className="primary" disabled={busy} onClick={()=>picker.current?.click()}>Add photos</button></div>
    </section>
    <p className="feedback" role="status">{message}</p>
    {items.length>0&&<>
      {!matches.length&&<p>No personal pieces match. <button className="link" onClick={reset}>Clear filters</button></p>}
      <div className="gallery">{matches.map(item=><button key={item.id} disabled={busy} data-personal onClick={()=>{
        setDraft(item);setRemoving(false);setError('');editor.current?.showModal()
      }}>
        <Photo item={item}/><strong>{item.name||'Untitled piece'}</strong>
        {[item.category,item.color].filter(Boolean).join(' · ')}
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
        <div className="tools">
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
        {removing?<p>Delete this piece and its photo from this browser?</p>:<>
          <label>Name<input placeholder="Untitled piece" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
          <label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
          {draft.category==='Tops'&&<label>Warmth<select value={draft.warmth||''} onChange={e=>setDraft({...draft,warmth:e.target.value})}>
            <option value="">Estimate from name</option>
            {['Light','Medium','Warm'].map(w=><option key={w}>{w}</option>)}
          </select></label>}
          <label>Fit<select value={draft.fit||''} onChange={e=>setDraft({...draft,fit:e.target.value})}>
            <option value="">Unspecified</option>
            {['Slim','Regular','Relaxed','Oversized','Wide'].map(f=><option key={f}>{f}</option>)}
          </select></label>
          <label>Color<input value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label>
          {draft.suggestion&&draft.color!==draft.suggestion&&<button className="link" type="button" onClick={()=>setDraft({...draft,color:draft.suggestion!})}>Use suggested color · {draft.suggestion}</button>}
        </>}
        {error&&<p role="alert">{error}</p>}
        <div className="action"><button type="button" disabled={busy} onClick={()=>setRemoving(!removing)}>{removing?'Cancel':'Delete'}</button>
      <button className="primary" disabled={busy}>{removing?'Confirm delete':'Save changes'}</button></div>
      </form>}
    </dialog>
  </>
}
