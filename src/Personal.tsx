import { useEffect, useRef, useState } from 'react'
import { listGarments, saveGarment, deleteGarment, type Garment } from './storage'

export const groups = ['Tops','Bottoms','Shoes','Outerwear','Accessories','One-pieces','Unsorted']

function Photo({item}:{item:Garment}) {
  const image=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const url=URL.createObjectURL(item.photo)
    image.current!.src=url
    return ()=>URL.revokeObjectURL(url)
  },[item.photo])
  return <img ref={image} className="personalPhoto" alt={item.name||'Clothing photo'} loading="lazy"/>
}

export function Personal({query,filter,reset}:{query:string,filter:string,reset:()=>void}) {
  const picker=useRef<HTMLInputElement>(null)
  const editor=useRef<HTMLDialogElement>(null)
  const [items,setItems]=useState<Garment[]>([])
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('Opening your wardrobe…')
  const [draft,setDraft]=useState<Garment>()
  const [error,setError]=useState('')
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
        setItems(old=>[item,...old])
      } catch {
        failures.push(file.name+' could not save. Check browser storage and try again.')
      }
    }
    setMessage('Saved '+(files.length-failures.length)+' of '+files.length+' in this browser. '+failures.join(' '))
    setBusy(false)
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
  return <>
    <section className="importer">
      <div><h2>My pieces{items.length?' ('+items.length+')':''}</h2>
        <p>One piece per photo. Choose several at once. Originals stay in this browser.</p></div>
      <input hidden ref={picker} type="file" multiple accept="image/*" onChange={e=>{
        const files=Array.from(e.target.files||[])
        e.target.value=''
        void add(files)
      }}/>
      <button className="primary" disabled={busy} onClick={()=>picker.current?.click()}>Add photos</button>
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
    <dialog ref={editor} aria-label="Edit piece" onClose={()=>setDraft(undefined)} onCancel={e=>{if(busy)e.preventDefault()}}>
      {draft&&<form onSubmit={e=>{e.preventDefault();void commit()}}>
        <button type="button" className="close" disabled={busy} aria-label="Close" onClick={()=>editor.current?.close()}>×</button>
        <Photo item={draft}/>
        {removing?<p>Delete this piece and its photo from this browser?</p>:<>
          <label>Name<input placeholder="Untitled piece" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
          <label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
          <label>Color<input value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label>
        </>}
        {error&&<p role="alert">{error}</p>}
        <div className="action"><button type="button" disabled={busy} onClick={()=>setRemoving(!removing)}>{removing?'Cancel':'Delete'}</button>
        <button className="primary" disabled={busy}>{removing?'Confirm delete':'Save changes'}</button></div>
      </form>}
    </dialog>
  </>
}
