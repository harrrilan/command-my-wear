import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import type { Garment } from './storage'
import { Style } from './Style'
import { candidates, combinations, isBottom, preferences, type Votes } from './looks'
import { Personal, groups, Photo } from './Personal'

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
const samples: {name:string, pieces: Item[]}[] = [
  {name:'Off duty', pieces:['tee','olive','sneakers','cap']},
  {name:'Open collar', pieces:['shirt','cream','loafers']},
  {name:'After hours', pieces:['jacket','denim','sneakers']}
]
const tabs = ['Today','Wardrobe','Style','Saved']
const categories = ['All', ...groups]
const date = new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
function Piece({id}: {id:Item}) {
  return <img src={'/garments/'+id+'.svg'} alt={clothes[id][2]+' '+clothes[id][0]} draggable={false}/>
}
function App(){
  const [page,setPage]=useState(location.hash==='#wardrobe'?'Wardrobe':location.hash==='#style'?'Style':'Today')
  const [pieces,setPieces]=useState<Garment[]>([])
  const [demo,setDemo]=useState(false)
  const [current,setCurrent]=useState(0)
  const [saved,setSaved]=useState<string[]>(()=>JSON.parse(localStorage.getItem('bookmarks')||'[]'))
  useEffect(()=>localStorage.setItem('bookmarks',JSON.stringify(saved)),[saved])
  const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000)
  const [choice,setChoice]=useState(()=>localStorage.getItem('today:'+day)||'')
  const [swaps,setSwaps]=useState<Record<string,string>>({})
  const style=page==='Style'
  const [votes,setVotes]=useState<Votes>(()=>JSON.parse(localStorage.getItem('styleVotes')||'{}'))
  function updateVotes(next:Votes){
    localStorage.setItem('styleVotes',JSON.stringify(next))
    setVotes(next)
    setSwaps({})
    setCurrent(0)
  }
  const options=candidates(pieces,day)
  const assess=preferences(options,votes)
  const picks=combinations(options,votes)
  const bottoms=pieces.filter(isBottom)
  for(const pick of picks){
    const alt=bottoms.find(x=>x.id===swaps[pick[0].id])
    if(alt&&picks.filter(other=>other[0]===pick[0]).length===1) pick[1]=alt
  }
  const personal=(parts:Garment[])=>({
    id:parts.map(p=>p.id).join('/'),name:parts[0].name||'Untitled top',
    description:parts.slice(1).map(p=>p.name||p.category).join(' · '),
    images:parts.map(p=><Photo key={p.id} item={p}/>)
  })
  const examples=samples.map((l,i)=>({id:'sample'+i,name:l.name,
    description:l.pieces.map(id=>clothes[id][0]).join(' · '),
    images:l.pieces.map(id=><Piece key={id} id={id}/>) }))
  const resolve=(id:string)=>{
    const parts=id.split('/').map(k=>pieces.find(p=>p.id===k))
    return parts.length>=2&&parts.every(p=>p!==undefined)?personal(parts):examples.find(l=>l.id===id)
  }
  const own=!demo&&picks.length>0
  const looks=page==='Saved'?saved.map(resolve).filter(l=>l!==undefined):own?picks.map(personal):examples
  const chosen=resolve(choice)
  const [filter,setFilter]=useState('All')
  const [query,setQuery]=useState('')
  const [detail,setDetail]=useState<Item>()
  const modal=useRef<HTMLDialogElement>(null)
  const touch=useRef<number | undefined>(undefined)
  const wardrobe=page==='Wardrobe'
  const visible=looks.map((_,i)=>i)
  const selected=visible.includes(current)?current:visible[0]
  const matches=items.filter(id=>(filter==='All'||clothes[id][1]===filter)&&clothes[id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(()=>{history.replaceState(null,'',wardrobe?'#wardrobe':style?'#style':location.pathname)},[page])
  function advance(by:number){
    setCurrent(visible[(visible.indexOf(selected)+by+visible.length)%visible.length])
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(style||wardrobe||!visible.length||modal.current?.open||e.altKey||e.ctrlKey||e.metaKey) return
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
      <nav>{tabs.map(t=><button key={t} aria-current={page===t?'page':undefined} onClick={()=>{setCurrent(0);setDemo(false);setPage(t)}}>{t}</button>)}</nav>
      <span className="date">{date}</span>
    </header>
    <main>
      <section className="intro">
        <h1>{style?'Style discovery':wardrobe?'Wardrobe':page==='Saved'?'Saved looks':'Today’s rotation'}</h1>
        {wardrobe?<input type="search" placeholder="Search pieces or colors" aria-label="Search wardrobe" value={query} onChange={e=>setQuery(e.target.value)}/>:
          !style && visible.length>1 && <div className="controls">
            <span aria-live="polite">{visible.indexOf(selected)+1} / {visible.length}</span>
            {[-1,1].map(n=><button key={n} aria-label={n===1?'Next look':'Previous look'} onClick={()=>advance(n)}>
              <svg width="24" height="24" viewBox="0 0 24 24" style={{transform:n<0?'rotate(180deg)':undefined}}><path d="M2 12h19m-8-8 8 8-8 8"/></svg>
            </button>)}
          </div>}
      </section>
      <div hidden={!wardrobe}>
        <div className="filters">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        <Personal onItems={setPieces} query={query} filter={filter} reset={()=>{setQuery('');setFilter('All')}}/>
        <h2 className="samples">Sample pieces</h2>
        <div className="gallery">{matches.map(id=><button key={id} data-item={id} onClick={()=>{setDetail(id);modal.current?.showModal()}}>
          <Piece id={id}/><strong>{clothes[id][0]}</strong>{clothes[id][2]}
        </button>)}</div>
        {!matches.length&&<p>No matching samples. <button className="link" onClick={()=>{setQuery('');setFilter('All')}}>Clear filters</button></p>}
      </div>
      {style&&<Style key={options.length} options={options} votes={votes} update={updateVotes} go={setPage}/>}
      {!style&&!wardrobe&&<>
        {page==='Today'&&pieces.length>0&&<div className="rotation">
          <span>{own?(picks[0].length===2?'Your pieces · Add shoes to complete these looks':'From your wardrobe'):'Sample looks'}</span>
          {picks.length?<button className="link" onClick={()=>{setDemo(!demo);setCurrent(0)}}>{own?'Show samples':'Use my pieces'}</button>:<span>Add a top and bottoms for personal looks.</span>}
          {own&&bottoms.length>1&&picks.filter(p=>p[0]===picks[selected][0]).length===1&&
            <button className="link" onClick={()=>{
              const [top,bottom]=picks[selected]
              setSwaps({...swaps,[top.id]:bottoms[(bottoms.indexOf(bottom)+1)%bottoms.length].id})
            }}>Swap bottoms</button>}
        </div>}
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
            const look=looks[i], active=i===selected, bookmarked=saved.includes(look.id)
            const why=page==='Today'&&own?assess(picks[i]):undefined
            return <article key={look.id} data-look={i} data-active={active}>
              <button className="look" aria-pressed={active} aria-label={'Select '+look.name} onClick={()=>setCurrent(i)}>
                <span className="flat">{look.images}</span>
                <strong>{look.name}</strong>
                <span className="description">{look.description}</span>
                {why&&<span className="explanation">
                  {why.reason&&<span className="liked">{why.reason}</span>}
                  {why.color||(!why.reason&&'Part of today’s rotation.')}
                </span>}
              </button>
              <button className="save" aria-label={(bookmarked?'Unsave ':'Save ')+look.name} aria-pressed={bookmarked}
                onClick={()=>setSaved(bookmarked?saved.filter(x=>x!==look.id):[...saved,look.id])}>
                <svg width="22" height="24" viewBox="0 0 22 24"><path d="M4 3h14v18l-7-5-7 5Z" fill={bookmarked?'currentColor':'none'}/></svg>
              </button>
            </article>
          })}
        </div>
        {!!visible.length&&<div className="action">
          <span aria-live="polite">{chosen===undefined?'Selected look': 'Today’s choice'}<em>{(chosen??looks[selected]).name} · {(chosen??looks[selected]).description}</em></span>
          <button className="primary" onClick={()=>{
            const next=choice===looks[selected].id?'':looks[selected].id
            localStorage.setItem('today:'+day,next)
            setChoice(next)
          }}>{choice===looks[selected].id?'Undo choice':chosen!==undefined?'Switch to '+looks[selected].name:'Wear this'}</button>
        </div>}
      </>}
    </main>
    <footer>{style?'Style preferences stay in this browser.':wardrobe?'Keep your originals. Clearing site data removes your local copies.':'Bookmarks and daily choices stay in this browser.'}</footer>
    <dialog ref={modal} aria-label="Piece details" onClick={e=>{if(e.target===e.currentTarget) modal.current?.close()}}>
      {detail&&<div><button className="close" aria-label="Close" onClick={()=>modal.current?.close()}>×</button><Piece id={detail}/>
        <strong>{clothes[detail][0]}</strong>{clothes[detail][2]} · {clothes[detail][1]}
        {samples.map((l,i)=>l.pieces.includes(detail)&&<button key={i} className="link" onClick={()=>{modal.current?.close();setDemo(true);setPage('Today');setCurrent(i)}}>View {l.name} →</button>)}
      </div>}
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
