import {useEffect,useRef,useState} from 'react'
import { Sky } from './Sky'
import {forecast,searchPlaces,type Weather,type Place} from './weather'
import type {Conditions} from './looks'
type Setting={place:Place}|{manual:Conditions}
function label(code:number){
  if(code===0)return 'Clear'
  if(code<3)return 'Partly cloudy'
  if(code===3)return 'Overcast'
  if(code<50)return 'Fog'
  if(code>=95)return 'Thunderstorms'
  if((code>=71&&code<=77)||code>=85)return 'Snow'
  return code<60?'Drizzle':'Rain'
}
function advice({feels,wet}:Conditions){
  const base=feels<6?'Wear a warm knit under a coat.':feels<16?'Layer a sweater over a light shirt.':feels<23?'Take a light layer you can remove.':'Choose a lightweight, breathable top.'
  return base+(wet?' Bring a waterproof layer.':'')
}
export function WeatherPanel({onChange}:{onChange:(value?:Conditions)=>void}){
  const [setting,setSetting]=useState<Setting|undefined>(()=>JSON.parse(localStorage.getItem('weatherSetting')||'null'))
  const [data,setData]=useState<Weather>()
  const [error,setError]=useState(false)
  const [count,refresh]=useState(0)
  const [manual,setManual]=useState(false)
  const [query,setQuery]=useState('')
  const [results,setResults]=useState<Place[]>([])
  const [status,setStatus]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const searchId=useRef(0)
  const place=setting&&'place' in setting?setting.place:undefined
  const input=setting&&'manual' in setting?setting.manual:undefined
  const conditions=input||(data?{feels:data.feels,wet:data.rain>=40||data.code>=51}:undefined)
  useEffect(()=>onChange(conditions),[input,data,onChange])
  useEffect(()=>{
    if(!place)return
    let current=true
    setError(false)
    forecast(place).then(w=>{if(current)setData(w)}).catch(()=>{if(current){setError(true);setData(undefined)}})
    const timer=setTimeout(()=>refresh(n=>n+1),30*60*1000)
    return ()=>{current=false;clearTimeout(timer)}
  },[place,count])
  function choose(next?:Setting){
    if(next)localStorage.setItem('weatherSetting',JSON.stringify(next))
    else localStorage.removeItem('weatherSetting')
    setSetting(next);setData(undefined);setError(false)
    dialog.current?.close()
  }
  function open(mode:boolean){
    searchId.current++;setManual(mode);setResults([]);setStatus('');setQuery('')
    dialog.current?.showModal()
  }
  const date=data&&new Date(data.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})
  return <>
    <section className="weather" aria-label="Weather">
      <Sky night={data&&!data.daylight} rain={conditions?.wet}/>
      <div className="weatherBody">
        {conditions?<><button aria-label="Change weather" className="link city" onClick={()=>open(!!input)}>{place?.name||'Manual weather'} ↗</button>
          {data&&<span className="stamp">{date} · {data.now} local</span>}
          <div className="readout"><span>{data?.temp??input?.feels}°C</span>
            <div>{data?label(data.code):input?.wet?'Wet':'Dry'}{data&&<small>Feels like {data.feels}° · H {data.high}° / L {data.low}°</small>}</div>
          </div>
          <p>{advice(conditions)}</p>
          {data&&<div className="metrics">Precipitation {data.rain}% max　 Wind {data.wind} km/h</div>}
        </>:<>
          <h2>{error?'Forecast unavailable':place?'Checking the forecast…':'Dress for the day'}</h2>
          <p>{place?place.name:'Choose a city to see the forecast and match today’s outfits to the weather.'}</p>
          <div className="tools">{error&&<button className="link" onClick={()=>refresh(count+1)}>Retry</button>}
            <button className="primary" onClick={()=>open(false)}>Choose city</button><button className="link" onClick={()=>open(true)}>Set manually</button></div>
        </>}
      </div>
    </section>
    {data&&<div className="hourly">{data.hours.map((h,i)=><div key={i}>
      <span>{h.time}</span><b>{h.temp}°</b><small>{label(h.code)}</small>
    </div>)}</div>}
    {place&&<div className="source"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather by Open-Meteo</a></div>}
    <dialog ref={dialog} className="location" aria-label="Weather settings">
      <div><button className="close" aria-label="Close weather settings" onClick={()=>dialog.current?.close()}>×</button>
        <h2>{manual?'Set weather':'Choose a city'}</h2>
        {manual?<form key={'manual-'+input?.feels} onSubmit={e=>{
          e.preventDefault()
          const form=new FormData(e.currentTarget)
          choose({manual:{feels:Number(form.get('degrees')),wet:form.has('wet')}})
        }}>
          <p>Use your own conditions until you change or clear them.</p>
          <label>Feels like (°C)<input required type="number" name="degrees" min="-70" max="65" defaultValue={input?.feels}/></label>
          <label className="wet"><input type="checkbox" name="wet" defaultChecked={input?.wet}/>Rain or snow expected</label>
          <button className="primary">Apply weather</button>
        </form>:<form onSubmit={async e=>{
          const id=++searchId.current
          e.preventDefault();setResults([]);setStatus('Searching…')
          try{
            const found=await searchPlaces(query)
            if(id!==searchId.current)return
            setResults(found);setStatus(found.length?'':'No matches. Check the spelling or try a nearby city.')
          }catch{if(id===searchId.current)setStatus('Search unavailable. Try manual weather.')}
        }}>
          <p>City searches and city coordinates go to Open-Meteo. Your wardrobe stays here.</p>
          <label>City<input required minLength={2} placeholder="Search by city" value={query} onChange={e=>{searchId.current++;setResults([]);setStatus('');setQuery(e.target.value)}}/></label>
          <button className="primary" disabled={status==='Searching…'}>Search</button>
          <p role="status">{status}</p>
          {results.map((p,i)=><button className="result" key={i} type="button" onClick={()=>choose({place:p})}>{p.name}</button>)}
        </form>}
        <button className="link" onClick={()=>setManual(!manual)}>{manual?'Choose city':'Set manually'}</button>
        {setting&&<button className="link" onClick={()=>choose()}>Clear weather</button>}
      </div>
    </dialog>
  </>
}
