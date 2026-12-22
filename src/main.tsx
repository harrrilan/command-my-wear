import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import { Personal, groups } from './Personal'

const clothes = {
  tee: ['Pocket tee', 'Tops', 'Ivory'],
  olive: ['Relaxed chinos', 'Bottoms', 'Olive'],
  sneakers: ['Low-top sneakers', 'Shoes', 'White'],
  shirt: ['Stripe shirt', 'Tops', 'Sky blue'],
  cream: ['Wide-leg twill', 'Bottoms', 'Ecru'],
  loafers: ['Penny loafers', 'Shoes', 'Brown'],
  jacket: ['Work jacket', 'Outerwear', 'Navy'],
  denim: ['Straight jeans', 'Bottoms', 'Washed blue'],
  cap: ['Six-panel cap', 'Accessories', 'Forest green']
}
type Item = keyof typeof clothes
const items = Object.keys(clothes) as Item[]
const looks: {name:string, pieces: Item[]}[] = [
  {name:'Off duty', pieces:['tee','olive','sneakers','cap']},
  {name:'Open collar', pieces:['shirt','cream','loafers']},
  {name:'After hours', pieces:['jacket','denim','sneakers']}
]
const tabs = ['Today','Wardrobe','Saved']
const categories = ['All', ...groups]
const date = new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
function Piece({id}: {id:Item}) {
  return <img src={'/garments/'+id+'.svg'} alt={clothes[id][2]+' '+clothes[id][0]} draggable={false}/>
}
function App(){
  const [page,setPage]=useState(location.hash==='#wardrobe'?'Wardrobe':'Today')
  const [current,setCurrent]=useState(0)
  const [saved,setSaved]=useState<number[]>([])
  const [chosen,setChosen]=useState<number>()
  const [filter,setFilter]=useState('All')
  const [query,setQuery]=useState('')
  const [detail,setDetail]=useState<Item>()
  const modal=useRef<HTMLDialogElement>(null)
  const touch=useRef<number | undefined>(undefined)
  const wardrobe=page==='Wardrobe'
  const visible=page==='Saved'? saved : [0,1,2]
  const selected=visible.includes(current)?current:visible[0]
  const matches=items.filter(id=>(filter==='All'||clothes[id][1]===filter)&&clothes[id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(()=>{history.replaceState(null,'',page==='Wardrobe'?'#wardrobe':location.pathname)},[page])
  function advance(by:number){
    setCurrent(visible[(visible.indexOf(selected)+by+visible.length)%visible.length])
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(wardrobe||!visible.length||modal.current?.open||e.altKey||e.ctrlKey||e.metaKey) return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        advance(e.key==='ArrowRight'?1:-1)
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <>
    <header><div className="brand">Command My Wear</div>
      <nav>{tabs.map(t=><button key={t} aria-current={page===t?'page':undefined} onClick={()=>setPage(t)}>{t}</button>)}</nav>
      <span className="date">{date}</span>
    </header>
    <main>
      <section className="intro">
        <h1>{wardrobe?'Wardrobe':page==='Saved'?'Saved looks':'Today’s rotation'}</h1>
        {wardrobe?<input type="search" placeholder="Search pieces or colors" aria-label="Search wardrobe" value={query} onChange={e=>setQuery(e.target.value)}/>:
          visible.length>1 && <div className="controls">
            <span aria-live="polite">{visible.indexOf(selected)+1} / {visible.length}</span>
            {[-1,1].map(n=><button key={n} aria-label={n===1?'Next look':'Previous look'} onClick={()=>advance(n)}>
              <svg width="24" height="24" viewBox="0 0 24 24" style={{transform:n<0?'rotate(180deg)':undefined}}><path d="M2 12h19m-8-8 8 8-8 8"/></svg>
            </button>)}
          </div>}
      </section>
      <div hidden={!wardrobe}>
        <div className="filters">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        <Personal query={query} filter={filter} reset={()=>{setQuery('');setFilter('All')}}/>
        <h2 className="samples">Sample pieces</h2>
        <div className="gallery">{matches.map(id=><button key={id} data-item={id} onClick={()=>{setDetail(id);modal.current?.showModal()}}>
          <Piece id={id}/><strong>{clothes[id][0]}</strong>{clothes[id][2]}
        </button>)}</div>
        {!matches.length&&<p>No matching samples. <button className="link" onClick={()=>{setQuery('');setFilter('All')}}>Clear filters</button></p>}
      </div>
      {!wardrobe&&<>
        {!visible.length&&<p>Bookmark a look in <button className="link" onClick={()=>setPage('Today')}>Today</button> to see it here.</p>}
        <div className="looks" onTouchStart={e=>touch.current=e.touches[0].clientX}
          onTouchCancel={()=>touch.current=undefined}
          onTouchEnd={e=>{
            if(touch.current===undefined) return
            const dx=e.changedTouches[0].clientX-touch.current
            if(Math.abs(dx)>45) advance(dx<0?1:-1)
            touch.current=undefined
          }}>
          {visible.map(i=>{
            const look=looks[i], active=i===selected, bookmarked=saved.includes(i)
            return <article key={i} data-look={i} data-active={active}>
              <button className="look" aria-pressed={active} aria-label={'Select '+look.name} onClick={()=>setCurrent(i)}>
                <span className="flat">{look.pieces.map(id=><Piece key={id} id={id}/>)}</span>
                <strong>{look.name}</strong>
                <span className="description">{look.pieces.map(id=>clothes[id][0]).join(' · ')}</span>
              </button>
              <button className="save" aria-label={(bookmarked?'Unsave ':'Save ')+look.name} aria-pressed={bookmarked}
                onClick={()=>setSaved(bookmarked?saved.filter(x=>x!==i):[...saved,i])}>
                <svg width="22" height="24" viewBox="0 0 22 24"><path d="M4 3h14v18l-7-5-7 5Z" fill={bookmarked?'currentColor':'none'}/></svg>
              </button>
            </article>
          })}
        </div>
        {!!visible.length&&<div className="action">
          <span aria-live="polite">{chosen===undefined?'Selected look': 'Today’s choice'}<em>{looks[chosen??selected].name}</em></span>
          <button className="primary" onClick={()=>setChosen(chosen===selected?undefined:selected)}>{chosen===selected?'Undo choice':chosen!==undefined?'Switch to '+looks[selected].name:'Wear this'}</button>
        </div>}
      </>}
    </main>
    <footer>{wardrobe?'Keep your originals. Clearing site data removes your local copies.':'Sample looks · Outfit choices last until reload'}</footer>
    <dialog ref={modal} aria-label="Piece details" onClick={e=>{if(e.target===e.currentTarget) modal.current?.close()}}>
      {detail&&<div><button className="close" aria-label="Close" onClick={()=>modal.current?.close()}>×</button><Piece id={detail}/>
        <strong>{clothes[detail][0]}</strong>{clothes[detail][2]} · {clothes[detail][1]}
        {looks.map((l,i)=>l.pieces.includes(detail)&&<button key={i} className="link" onClick={()=>{modal.current?.close();setPage('Today');setCurrent(i)}}>View {l.name} →</button>)}
      </div>}
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
