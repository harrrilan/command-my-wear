export type Wear={id:string,date:string,look:string}

const milliseconds=86400000
export function localDate(now=new Date()){
  return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function dayNumber(date:string){
  return Date.parse(date)/milliseconds
}

export function loadHistory():Wear[]{
  const stored=localStorage.getItem('wearLog')
  if(stored!==null)return JSON.parse(stored)
  // The first prototype stored a single choice under each local day number.
  const events:Wear[]=[]
  for(const key of Object.keys(localStorage)){
    if(!/^today:\d{1,6}$/.test(key))continue
    const look=localStorage.getItem(key)
    if(!look?.includes('/'))continue
    const date=new Date(Number(key.slice(6))*milliseconds).toISOString().slice(0,10)
    events.push({id:'daily:'+date,date,look})
  }
  return events
}

export function wearStats(events:Wear[],today:string){
  const stats=new Map<string,{count:number,last:string}>()
  const recent=new Map<string,number>()
  for(const event of events){
    const age=dayNumber(today)-dayNumber(event.date)
    if(age<0)continue
    for(const id of new Set(event.look.split('/'))){
      const old=stats.get(id)
      stats.set(id,{count:(old?.count||0)+1,last:old&&old.last>event.date?old.last:event.date})
      // Keep today's selection stable. Only penalize previous calendar days.
      if(age>=1&&age<=3)recent.set(id,Math.max(recent.get(id)||0,(4-age)*.5))
    }
  }
  return {stats,recent}
}
