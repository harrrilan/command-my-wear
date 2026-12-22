import {useState, type ReactNode} from 'react'
import type {Wear} from './wear'
import './calendar.css'

type Props = {
  events: Wear[]
  today: string
  renderLook: (id:string)=>ReactNode
  onDelete: (id:string)=>void
  onAdd: (date:string)=>void
}

// Dates are local calendar labels. Never parse a bare ISO date as a UTC instant.
const pad = (n:number)=>String(n).padStart(2,'0')
const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']

export function Calendar({events,today,renderLook,onDelete,onAdd}:Props){
  const [selected,select]=useState(today)
  const [year,month]=selected.split('-').map(Number)
  const first=new Date(year,month-1,1)
  const offset=(first.getDay()+6)%7
  const length=new Date(year,month,0).getDate()
  const prefix=selected.slice(0,7)
  const monthly=events.filter(e=>e.date.slice(0,7)===prefix)
  const entries=monthly.filter(e=>e.date===selected)
  const current=prefix===today.slice(0,7)
  function changeMonth(delta:number){
    const date=new Date(year,month-1+delta,1)
    const next=date.getFullYear()+'-'+pad(date.getMonth()+1)
    select(next===today.slice(0,7)?today:next+'-01')
  }
  return <div className="wearCalendar">
    <section aria-label="Outfit calendar">
      <div className="monthHeading">
        <h2 aria-live="polite">{first.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2>
        <div className="controls">
          <button aria-label="Previous month" onClick={()=>changeMonth(-1)}>←</button>
          <button aria-label="Next month" disabled={current} onClick={()=>changeMonth(1)}>→</button>
        </div>
      </div>
      <div className="monthGrid">
        {weekdays.map(w=><span key={w}>{w}</span>)}
        {Array.from({length},(_,i)=>{
          const date=prefix+'-'+pad(i+1)
          const count=monthly.filter(e=>e.date===date).length
          return <button key={date} style={i===0?{gridColumnStart:offset+1}:undefined}
            disabled={date>today} aria-label={date} aria-pressed={date===selected}
            aria-current={date===today?'date':undefined} aria-description={count+' outfits logged'}
            onClick={()=>select(date)}>
            {i+1}
            {count>0&&<span className="wearMarks">{'•'.repeat(Math.min(3,count))}</span>}
          </button>
        })}
      </div>
      <div className="monthSummary">
        <span>{monthly.length} {monthly.length===1?'outfit':'outfits'} logged this month</span>
        {selected!==today&&<button className="link" onClick={()=>select(today)}>Go to today</button>}
      </div>
    </section>
    <section className="wearDay" aria-label="Daily wear history">
      <h2 aria-live="polite">{new Date(selected+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h2>
      {!entries.length&&<p>No outfits logged for this day.</p>}
      {entries.map(entry=><article key={entry.id} className="wearEntry">
        {renderLook(entry.look)}
        <button className="link" onClick={()=>onDelete(entry.id)}>Remove entry</button>
      </article>)}
      <button className="primary" disabled={selected>today} onClick={()=>onAdd(selected)}>Log outfit</button>
    </section>
  </div>
}
