import { Travel } from './Travel'
import { Sync } from './Sync'
import {WeatherPanel} from './WeatherPanel'
import { useMemo, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import {Calendar} from './Calendar'
import {LogOutfit} from './LogOutfit'
import {dayNumber,localDate,loadHistory,wearStats,type Wear} from './wear'
import type { Garment } from './storage'
import { Style } from './Style'
import { candidates, combinations, isBottom, preferences, weatherMatch, type Conditions, type Votes } from './looks'
import { Personal, groups, Photo } from './Personal'
import './wardrobe.css'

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
const tabs = ['Today','Wardrobe','Style','Saved','Calendar','Travel','Settings']
const categories = ['All', ...groups]

function Piece({id}: {id:Item}) {
  return <img src={'/garments/'+id+'.svg'} alt={clothes[id][2]+' '+clothes[id][0]} draggable={false}/>
}
function App(){
  const [page,setPage]=useState(location.hash==='#travel'?'Travel':['#sync','#settings'].includes(location.hash)?'Settings':location.hash==='#calendar'?'Calendar':location.hash==='#wardrobe'?'Wardrobe':location.hash==='#style'?'Style':'Today')
  const [processing,setProcessing]=useState(true)
  const [pieces,setPieces]=useState<Garment[]>([])
  const [demo,setDemo]=useState(false)
  const [current,setCurrent]=useState(0)
  const [saved,setSaved]=useState<string[]>(()=>JSON.parse(localStorage.getItem('bookmarks')||'[]'))
  useEffect(()=>localStorage.setItem('bookmarks',JSON.stringify(saved)),[saved])
  const [today,setToday]=useState(()=>localDate())
  useEffect(()=>{
    const update=()=>setToday(localDate())
    const timer=setInterval(update,30000)
    window.addEventListener('focus',update)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',update)}
  },[])
  const date=new Date(today+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
  const day=dayNumber(today)
  const travel=page==='Travel'
  const sync=page==='Settings'
  const calendar=page==='Calendar'
  const [conditions,setConditions]=useState<Conditions>()
  const [events,setEvents]=useState(loadHistory)
  const [logging,setLogging]=useState('')
  const [sample,setSample]=useState('')
  const [notice,setNotice]=useState('')
  const [removed,setRemoved]=useState<Wear>()
  const {stats,recent,pairAge}=wearStats(events,today)
  const primary='daily:'+today
  const daily=events.find(e=>e.id===primary)
  function store(next:Wear[]){
    try {
      localStorage.setItem('wearLog',JSON.stringify(next))
      setEvents(next)
      setNotice('')
      setRemoved(undefined)
      return true
    }catch{
      setNotice('Could not save wear history. Check browser storage.')
      return false
    }
  }
  function record(entry:Wear){
    if(entry.date>localDate())return 'Choose today or an earlier date.'
    const key=(look:string)=>look.split('/').sort().join('/')
    if(events.some(e=>e.date===entry.date&&e.id!==entry.id&&key(e.look)===key(entry.look))){
      return 'This outfit is already logged on that date.'
    }
    return store([...events.filter(e=>e.id!==entry.id),entry])?'':'Could not save wear history.'
  }
  const [swaps,setSwaps]=useState<Record<string,string>>({})
  const style=page==='Style'
  const [votes,setVotes]=useState<Votes>(()=>JSON.parse(localStorage.getItem('styleVotes')||'{}'))
  function updateVotes(next:Votes){
    localStorage.setItem('styleVotes',JSON.stringify(next))
    setVotes(next)
    setSwaps({})
    setCurrent(0)
  }
  const options=candidates(pieces,day,conditions)
  const addRef=useRef<HTMLDialogElement>(null)
  const [auto,setAuto]=useState(()=>localStorage.getItem('autoCatalog')!=='off')
  const [editing,setEditing]=useState(false)
  const [transfer,setTransfer]=useState(false)
  const changes=useMemo(()=>({pieces,votes,saved,events}),[pieces,votes,saved,events])
  const assess=preferences(options,votes,pairAge)
  const picks=combinations(options,votes,3,recent,conditions,pairAge)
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
  if(conditions){
    const points=(id:string)=>conditions.feels<16?(id==='sample2'?2:id==='sample1'?1:0):
      conditions.feels>=23?(id==='sample0'?2:id==='sample1'?1:0):0
    examples.sort((a,b)=>points(b.id)-points(a.id))
  }
  const own=!demo&&picks.length>0
  const looks=page==='Saved'?saved.map(resolve).filter(l=>l!==undefined):own?picks.map(personal):examples
  const [filter,setFilter]=useState('All')
  const [query,setQuery]=useState('')
  const [detail,setDetail]=useState<Item>()
  const modal=useRef<HTMLDialogElement>(null)
  const touch=useRef<number | undefined>(undefined)
  const wardrobe=page==='Wardrobe'
  const visible=looks.map((_,i)=>i)
  const selected=visible.includes(current)?current:visible[0]
  const choice=looks[selected]?.id.startsWith('sample')?sample:daily?.look||''
  const chosen=resolve(choice)
  const matches=items.filter(id=>(filter==='All'||clothes[id][1]===filter)&&clothes[id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(()=>{history.replaceState(null,'',travel?'#travel':sync?'#settings':calendar?'#calendar':wardrobe?'#wardrobe':style?'#style':location.pathname)},[page])
  function advance(by:number){
    setCurrent(visible[(visible.indexOf(selected)+by+visible.length)%visible.length])
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(transfer||travel||sync||document.querySelector('dialog[open]')||calendar||style||wardrobe||!visible.length||modal.current?.open||e.altKey||e.ctrlKey||e.metaKey) return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        advance(e.key==='ArrowRight'?1:-1)
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <>
    {transfer&&<div className="syncNotice" role="status">Syncing wardrobe…</div>}
    <header inert={transfer}><div className="brand">Command My Wear</div>
      <nav>{tabs.map(t=><button key={t} aria-current={page===t?'page':undefined} onClick={()=>{setCurrent(0);setDemo(false);setPage(t)}}>{t}</button>)}</nav>
      <span className="date">{date}</span>
    </header>
    <main inert={transfer&&!sync}>
      {page==='Today'&&<WeatherPanel onChange={setConditions}/>}
      <section className="intro">
        <h1>{travel?'Travel planner':sync?'Settings':calendar?'Wear history':style?'Style discovery':wardrobe?'Wardrobe':page==='Saved'?'Saved looks':'Today’s outfits'}</h1>
        {wardrobe?<button className="primary addPieces" disabled={processing} onClick={()=>addRef.current?.showModal()}><span aria-hidden>＋ </span>Add pieces</button>:
          !travel && !sync && !calendar && !style && visible.length>1 && <div className="controls">
            <span aria-live="polite">{visible.indexOf(selected)+1} / {visible.length}</span>
            {[-1,1].map(n=><button key={n} aria-label={n===1?'Next look':'Previous look'} onClick={()=>advance(n)}>
              <svg width="24" height="24" viewBox="0 0 24 24" style={{transform:n<0?'rotate(180deg)':undefined}}><path d="M2 12h19m-8-8 8 8-8 8"/></svg>
            </button>)}
          </div>}
      </section>
      <div hidden={!wardrobe} className="collection">
        <div className="browse"><input type="search" placeholder="Search pieces or colors" aria-label="Search wardrobe" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="filters">{categories.map(c=><button key={c} aria-pressed={filter===c} onClick={()=>setFilter(c)}>{c}</button>)}</div></div>
        <Personal busy={processing} setBusy={setProcessing} auto={auto} addRef={addRef} setEditing={setEditing} stats={stats} onItems={setPieces} query={query} filter={filter} reset={()=>{setQuery('');setFilter('All')}}/>
        {!pieces.length&&<><p className="sampleLabel">Sample collection <span>Add your first piece to make this space yours.</span></p>
        <div className="gallery">{matches.map(id=><button key={id} data-item={id} onClick={()=>{setDetail(id);modal.current?.showModal()}}>
          <Piece id={id}/><strong>{clothes[id][0]}</strong>{clothes[id][2]}
        </button>)}</div>
        {!matches.length&&<p>No matching samples. <button className="link" onClick={()=>{setQuery('');setFilter('All')}}>Clear filters</button></p>}</>}
      </div>
      {style&&<Style key={options.length} options={options} votes={votes} update={updateVotes} go={setPage}/>}
      {notice&&<p role="alert">{notice}</p>}
      {calendar&&<>
        {removed&&<p role="status">Entry removed. <button className="link" onClick={()=>{const error=record(removed);if(error)setNotice(error)}}>Undo removal</button></p>}
        <Calendar today={today} events={events} onAdd={setLogging} onDelete={id=>{
          if(store(events.filter(e=>e.id!==id)))setRemoved(events.find(e=>e.id===id))
        }} renderLook={id=><div className="wearThumbs">{id.split('/').map(key=>{
          const item=pieces.find(p=>p.id===key)
          return item?<span key={key}><Photo item={item}/>{item.name||item.category}</span>:<span key={key}>Piece unavailable</span>
        })}</div>}/>
        {logging&&<LogOutfit date={logging} pieces={pieces} close={()=>setLogging('')}
          save={look=>record({id:crypto.randomUUID(),date:logging,look})}/>}
      </>}
      {travel&&<Travel items={pieces} votes={votes} add={()=>setPage('Wardrobe')}/>}
      <div hidden={!sync}>
        <Sync processing={processing||editing||!!logging} count={pieces.length} changes={changes} active={sync} onTransfer={setTransfer}/>
        <section className="photoSettings">
          <h2>Photos</h2>
          <div>
            <label><input type="checkbox" checked={auto} disabled={processing||transfer} onChange={e=>{
              setAuto(e.target.checked)
              try{localStorage.setItem('autoCatalog',e.target.checked?'on':'off')}catch{ /* Session only */ }
            }}/>Catalog processing</label>
            <p>Remove backgrounds, balance light and soften wrinkles on this device. You can always switch back to the original.</p>
            <small><a href="https://huggingface.co/briaai/RMBG-1.4" target="_blank" rel="noreferrer">BRIA RMBG 1.4</a> · Personal use · 44 MB on first use</small>
            <p>Photos in this browser · {(pieces.reduce((n,p)=>n+p.photo.size+(p.cutout?.size||0),0)/1e6).toFixed(1)} MB. Clearing site data removes local copies. Keep your originals.</p>
          </div>
        </section>
      </div>
      {!travel&&!sync&&!calendar&&!style&&!wardrobe&&<>
        {page==='Today'&&!pieces.length&&conditions&&<p className="demoNote">Sample looks · Add your own pieces in Wardrobe for personal matches.</p>}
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
            const tip=why?weatherMatch(picks[i],conditions).text:''
            const explanation=why&&([why.rotation,tip].filter(Boolean).join(' ')||why.color||(!why.reason&&'Part of today’s rotation.'))
            return <article key={look.id} data-look={i} data-active={active}>
              <button className="look" aria-pressed={active} aria-label={'Select '+look.name} onClick={()=>setCurrent(i)}>
                <span className="flat">{look.images}</span>
                <strong>{look.name}</strong>
                <span className="description">{look.description}</span>
                {why&&<span className="explanation">
                  {why.reason&&<span className="liked">{why.reason}</span>}
                  {explanation}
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
          <button className="primary" onClick={e=>{
            if(e.detail>1)return
            const next=choice===looks[selected].id?'':looks[selected].id
            if(looks[selected].id.startsWith('sample'))setSample(next)
            else if(!next)store(events.filter(e=>e.id!==primary))
            else {
              const error=record({id:primary,date:today,look:next})
              if(error)setNotice(error)
            }
          }}>{choice===looks[selected].id?'Undo choice':chosen!==undefined?'Switch to '+looks[selected].name:'Wear this'}</button>
        </div>}
      </>}
    </main>
    {travel&&<footer>Your trip and packing progress stay in this browser.</footer>}
    <dialog ref={modal} aria-label="Piece details" onClick={e=>{if(e.target===e.currentTarget) modal.current?.close()}}>
      {detail&&<div><button className="close" aria-label="Close" onClick={()=>modal.current?.close()}>×</button><Piece id={detail}/>
        <strong>{clothes[detail][0]}</strong>{clothes[detail][2]} · {clothes[detail][1]}
        {samples.map((l,i)=>l.pieces.includes(detail)&&<button key={i} className="link" onClick={()=>{modal.current?.close();setDemo(true);setPage('Today');setCurrent(examples.findIndex(x=>x.id==='sample'+i))}}>View {l.name} →</button>)}
      </div>}
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
