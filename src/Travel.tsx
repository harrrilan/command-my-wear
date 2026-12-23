import {useState} from 'react'
import {Photo} from './Personal'
import {isBottom,weatherMatch,type Votes} from './looks'
import {localDate,dayNumber} from './wear'
import {searchPlaces,tripForecast,type Place} from './weather'
import {planTrip,reviseDay,packingIds,type TripDay} from './trip'
import type {Garment} from './storage'
import './travel.css'

type Trip={destination:string,start:string,end:string,pin:string,days:TripDay[],packed:string[],wearFirst:boolean,forecastDate?:string}
const key='travelPlan'
const dateAt=(start:string,i:number)=>new Date((dayNumber(start)+i)*86400000).toISOString().slice(0,10)
const label=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})
const name=(item:Garment)=>item.name||[item.color,item.category].filter(Boolean).join(' ')
function initial():Trip{
  const start=localDate()
  return {destination:'',start,end:dateAt(start,2),pin:'',days:[],packed:[],wearFirst:false}
}
function load():Trip{
  try{return JSON.parse(localStorage.getItem(key)||'null')||initial()}catch{return initial()}
}

export function Travel({items,votes,add}:{items:Garment[],votes:Votes,add:()=>void}){
  const [trip,setTrip]=useState(load)
  const [editing,edit]=useState(!trip.days.length)
  const [draft,setDraft]=useState(trip)
  const [places,setPlaces]=useState<Place[]>([])
  const [busy,setBusy]=useState(false)
  const [message,say]=useState('')
  const byId=new Map(items.map(x=>[x.id,x]))
  const pieces=(ids:string[])=>ids.map(id=>byId.get(id)).filter(x=>x!==undefined)
  const shoes=items.filter(x=>x.category==='Shoes')
  const ids=packingIds(trip.days,trip.pin)
  const worn=trip.wearFirst?trip.days[0]?.ids||[]:[]
  const bag=pieces(ids.filter(id=>!worn.includes(id)))
  function usage(id:string){
    const n=trip.days.filter(d=>d.ids.includes(id)).length
    return n===0?'Extra piece':n===1?'1 day':n+' days'
  }
  const count=bag.filter(x=>trip.packed.includes(x.id)).length
  const duration=dayNumber(draft.end)-dayNumber(draft.start)+1
  const valid=duration>=1&&duration<=21
  function save(next:Trip,notice=''){
    const needed=new Set(packingIds(next.days,next.pin))
    next={...next,packed:next.packed.filter(id=>needed.has(id)&&(!next.wearFirst||!next.days[0].ids.includes(id)))}
    setTrip(next)
    say(notice)
    try{localStorage.setItem(key,JSON.stringify(next))}
    catch{say('Could not save this plan. Keep this page open and check browser storage.')}
  }
  async function find(){
    setBusy(true);setPlaces([]);say('')
    try{
      const results=await searchPlaces(draft.destination.split(',')[0])
      setPlaces(results)
      if(!results.length)say('City not found. Try another name or plan without weather.')
    }catch{say('City search unavailable. You can still plan without weather.')}
    finally{setBusy(false)}
  }
  async function build(place?:Place){
    if(!valid||!draft.destination.trim())return
    setBusy(true)
    let forecast:Awaited<ReturnType<typeof tripForecast>>={}
    let warning=''
    if(place){
      try{forecast=await tripForecast(place)}
      catch{warning='Forecast unavailable. Outfits planned without weather.'}
    }
    const destination=place?.name||draft.destination.trim()
    const days=Array.from({length:duration},(_,i)=>{
      const date=dateAt(draft.start,i)
      const old=draft.days[i]
      const conditions=forecast[date]
      return {activity:old?.activity||'Everyday',ids:[],wet:conditions?.wet??false,feels:conditions?.feels}
    })
    const hasWeather=days.some(day=>day.feels!==undefined)
    if(place&&!hasWeather&&!warning)warning='No forecast for these dates yet. Outfits planned without weather.'
    const pin=byId.has(draft.pin)?draft.pin:''
    const planned=planTrip(items,votes,days,pin)
    save({...draft,destination,pin,days:planned,forecastDate:hasWeather?localDate():undefined},warning)
    edit(false);setPlaces([]);setBusy(false)
  }
  function update(i:number,day:TripDay){
    save({...trip,days:trip.days.map((d,j)=>j===i?day:d)})
  }
  function changeActivity(i:number,activity:string){
    save({...trip,days:reviseDay(items,votes,trip.days,trip.pin,i,activity)})
  }
  function swap(i:number){
    const days=reviseDay(items,votes,trip.days,trip.pin,i)
    const same=days[i].ids.join('/')===trip.days[i].ids.join('/')
    save({...trip,days},same?'No alternative for day '+(i+1)+'. Try adding another top or bottom.':'')
  }
  function swapShoes(i:number){
    const day=trip.days[i]
    const current=shoes.findIndex(x=>day.ids.includes(x.id))
    const next=shoes[(current+1)%shoes.length]
    update(i,{...day,ids:day.ids.map(id=>id===shoes[current].id?next.id:id)})
  }
  function start(next:Trip){
    setDraft(next);edit(true);say('');setPlaces([])
  }
  const ready=items.some(x=>x.category==='Tops'&&!/\b(jacket|coat)\b/i.test(x.name))&&items.some(isBottom)
  const missing=ids.some(id=>!byId.has(id))
  return <section className="travel">
    {message&&<p role="status">{message}</p>}
    {editing?<div className="tripSetup">
      <div className="tripCover">
        <div>Trip details</div>
        <h2>Where are <br/>you going?</h2>
        <p>One outfit for each day, with a packing list built from your wardrobe.</p>
      </div>
      <form onSubmit={e=>{e.preventDefault();void build()}}>
        <fieldset disabled={busy}>
          <label>Destination<input required maxLength={90} placeholder="City or region" value={draft.destination} onChange={e=>{setPlaces([]);say('');setDraft({...draft,destination:e.target.value})}}/></label>
          <div className="tripDates">
            <label>Departure<input type="date" required value={draft.start} onChange={e=>{
              const start=e.target.value
              setDraft({...draft,start,end:start&&start>draft.end?dateAt(start,2):draft.end})
            }}/></label>
            <label>Return<input type="date" required value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/></label>
          </div>
          <label>Bring along<select value={byId.has(draft.pin)?draft.pin:''} onChange={e=>setDraft({...draft,pin:e.target.value})}>
            <option value="">No must-have piece</option>
            {items.map(x=><option key={x.id} value={x.id}>{name(x)}</option>)}
          </select></label>
          {!valid&&<p role="alert">Choose 1 to 21 days, including your return date.</p>}
          {!ready?<p>Add a top and bottoms to plan your first outfit. <button type="button" className="link" onClick={add}>Add clothes</button></p>:<>
            {trip.days.length>0&&<p>Planning again replaces the saved itinerary in this browser.</p>}
            <button className="primary" disabled={!valid||!draft.destination.trim()}>Plan outfits</button>
            <button type="button" className="link" disabled={!valid||draft.destination.trim().length<2} onClick={find}>Plan with destination weather</button>
            <small>Optional · Search Open-Meteo for the next 16 days.</small>
            {places.map(p=><button type="button" className="link" key={p.name+p.latitude+p.longitude} onClick={()=>build(p)}>{p.name} →</button>)}
          </>}
          {busy&&<p role="status">Checking weather…</p>}
          {trip.days.length>0&&<button type="button" className="link" onClick={()=>{edit(false);say('')}}>Cancel</button>}
        </fieldset>
      </form>
    </div>:<>
      <div className="tripBanner">
        <div><h2>{trip.destination}</h2>
          {label(trip.start)} – {label(trip.end)} · {trip.days.length} {trip.days.length===1?'day':'days'} · {pieces(ids).length} pieces</div>
        <div><button className="link" onClick={()=>start(trip)}>Edit trip</button>
          <button className="link" onClick={()=>start(initial())}>New trip</button></div>
      </div>
      {missing&&<p role="alert">Some pieces are missing from this wardrobe. Edit the trip to rebuild the list before packing.</p>}
      <div className="itinerary">
        <div>
          <div className="tripTitle"><h2>Daily outfits</h2><a href="#packing" onClick={e=>{e.preventDefault();document.getElementById('packing')?.focus()}}>Packing list ↓</a></div>
          <small>{trip.forecastDate?'Feels-like highs · Wet at 50% rain chance or more · Open-Meteo, '+trip.forecastDate:'No forecast used. Edit trip to check destination weather.'}</small>
          {trip.days.map((day,i)=>{
            const clothes=pieces(day.ids)
            const complete=clothes.length===day.ids.length&&clothes.length>=2
            const hasShoe=clothes.some(x=>x.category==='Shoes')
            const needsLayer=day.wet||(day.feels!==undefined&&day.feels<16)
            const tip=complete&&day.feels!==undefined?weatherMatch(clothes,{feels:day.feels,wet:day.wet}).text:''
            return <div className="tripDay" key={i}>
              <div className="tripInfo"><strong>{label(dateAt(trip.start,i))}</strong>
                {day.feels!==undefined?<small>{day.feels}°C{day.wet?' · Wet':''}</small>:trip.forecastDate&&<small>Forecast unavailable</small>}
                <select aria-label={'Day '+(i+1)+' activity'} value={day.activity} onChange={e=>changeActivity(i,e.target.value)}>
                  {['Everyday','Dinner','Walking','Transit'].map(a=><option key={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <div className="tripClothes">{clothes.map(x=><div key={x.id}><Photo item={x}/>{name(x)}</div>)}</div>
                {!complete?<p>Look incomplete. Check your wardrobe.</p>:<>
                  {needsLayer&&!clothes.some(x=>x.category==='Outerwear')&&<p>{day.wet?'Bring a rain layer.':'Bring a warm layer.'}</p>}
                  {!hasShoe&&<p>Add shoes to complete this look.</p>}
                  {day.activity==='Dinner'&&(!/\b(shirt|polo|oxford|button[- ]down)\b/i.test(clothes[0].name)||/\bt[- ]?shirt\b/i.test(clothes[0].name))&&<p>Check the dinner dress code.</p>}
                  {tip&&<small>{tip}</small>}
                </>}
                <button className="link" aria-label={'Swap look day '+(i+1)} onClick={()=>swap(i)}>Swap look</button>
                {hasShoe&&shoes.length>1&&<button className="link" aria-label={'Swap shoes day '+(i+1)} onClick={()=>swapShoes(i)}>Swap shoes</button>}
              </div>
            </div>
          })}
        </div>
        <aside className="packing" id="packing" tabIndex={-1}>
          <div className="tripTitle"><h2>Packing list</h2><span aria-live="polite">{count} / {bag.length}</span></div>
          <progress aria-label="Packed pieces" value={count} max={bag.length||1}/>
          <label className="wearFirst"><input type="checkbox" checked={trip.wearFirst} onChange={()=>save({...trip,wearFirst:!trip.wearFirst})}/>Wear the first outfit in transit</label>
          {bag.map(x=><label key={x.id}>
            <Photo item={x}/><span>{name(x)}<small>{x.id===trip.pin?'Must-have · ':''}{usage(x.id)}</small></span>
            <input type="checkbox" aria-label={name(x)} checked={trip.packed.includes(x.id)} onChange={e=>save({...trip,packed:e.target.checked?[...trip.packed,x.id]:trip.packed.filter(id=>id!==x.id)})}/>
          </label>)}
          {worn.length>0&&<p>In transit · {pieces(worn).map(name).join(', ')}</p>}
          <small>Remember any unlisted essentials, like socks and underwear.</small>
        </aside>
      </div>
    </>}
  </section>
}
