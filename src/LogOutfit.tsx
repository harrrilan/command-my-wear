import {useEffect,useRef,useState} from 'react'
import {Photo} from './Personal'
import type {Garment} from './storage'

export function LogOutfit({date,pieces,close,save}:{
  date:string,pieces:Garment[],close:()=>void,save:(look:string)=>string
}){
  const ref=useRef<HTMLDialogElement>(null)
  const [selected,setSelected]=useState<string[]>([])
  const [error,setError]=useState('')
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog ref={ref} className="wearPicker" aria-label="Log outfit" onClose={close}>
    <div><h2>What did you wear?</h2>
      <p>{date} · Choose the pieces you wore together.</p>
      {!pieces.length&&<p>Add your clothes in Wardrobe to log an outfit.</p>}
      <div className="wearPieces">{pieces.map(p=>
        <button key={p.id} aria-pressed={selected.includes(p.id)} onClick={()=>{
          setError('')
          setSelected(selected.includes(p.id)?selected.filter(x=>x!==p.id):[...selected,p.id])
        }}><Photo item={p}/>{p.name||p.category}</button>
      )}</div>
      {error&&<p role="alert">{error}</p>}
      <div className="action"><button onClick={close}>Cancel</button>
        <button className="primary" disabled={!selected.length} onClick={()=>{
          const message=save(selected.join('/'))
          if(message)setError(message)
          else close()
        }}>Save outfit</button>
      </div>
    </div>
  </dialog>
}
