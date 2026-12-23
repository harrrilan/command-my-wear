export type Place={name:string,latitude:number,longitude:number}
export type Weather={
  now:string,daylight:boolean,temp:number,feels:number,low:number,high:number,rain:number,wind:number,code:number,
  hours:{time:string,temp:number,code:number}[],date:string
}

async function request(endpoint:string,params:Record<string,string>){
  const url=endpoint+'?'+new URLSearchParams(params)
  const response=await fetch(url,{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error('Weather service unavailable. Try again later.')
  const data=await response.json()
  if(!data||typeof data!=='object'||Array.isArray(data)||data.error)throw Error('Invalid weather service response.')
  return data
}

function coordinates(lat:number,lon:number){
  return Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180
}

export async function searchPlaces(query:string):Promise<Place[]>{
  const name=query.trim()
  if(name.length<2)return []
  const {results}=await request('https://geocoding-api.open-meteo.com/v1/search',{name,count:'6',language:'en'})
  if(results===undefined)return []
  if(!Array.isArray(results))throw Error('Invalid city search response.')
  const places:Place[]=[]
  for(const city of results){
    if(!city||typeof city.name!=='string'||!coordinates(city.latitude,city.longitude))continue
    const parts=[city.name,city.admin1,city.country].filter(Boolean)
    places.push({name:[...new Set(parts)].join(', '),latitude:city.latitude,longitude:city.longitude})
  }
  return places
}

function rounded(value:unknown){
  if(typeof value!=='number'||!Number.isFinite(value))throw Error('Incomplete forecast. Try another location.')
  return Math.round(value)
}

export async function forecast({latitude,longitude}:Place):Promise<Weather>{
  if(!coordinates(latitude,longitude))throw Error('Invalid location.')
  const {current,daily,hourly}=await request('https://api.open-meteo.com/v1/forecast',{
    latitude:String(latitude),longitude:String(longitude),timezone:'auto',forecast_days:'2',
    temperature_unit:'celsius',wind_speed_unit:'kmh',
    current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
    daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max',
    hourly:'temperature_2m,weather_code'
  })
  // Compare local ISO labels directly so another city's midnight uses its own date.
  const timestamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
  if(!timestamp.test(current?.time)||!Array.isArray(hourly?.time))throw Error('Missing local forecast times.')
  const date=current.time.slice(0,10)
  const day=daily?.time?.indexOf(date)
  const start=hourly.time.findIndex((t:string)=>t>current.time)
  if(!(day>=0)||start<0||hourly.time.length<start+6)throw Error('Incomplete forecast.')
  const hours=hourly.time.slice(start,start+6).map((t:string,i:number)=>{
    if(!timestamp.test(t))throw Error('Invalid hourly time.')
    return {time:t.slice(11),temp:rounded(hourly.temperature_2m?.[start+i]),code:rounded(hourly.weather_code?.[start+i])}
  })
  return {
    now:current.time.slice(11),daylight:current.is_day===1,temp:rounded(current.temperature_2m),feels:rounded(current.apparent_temperature),
    low:rounded(daily.temperature_2m_min?.[day]),high:rounded(daily.temperature_2m_max?.[day]),
    rain:rounded(daily.precipitation_probability_max?.[day]),wind:rounded(current.wind_speed_10m),
    code:rounded(current.weather_code),hours,date
  }
}

export async function tripForecast({latitude,longitude}:Place){
  if(!coordinates(latitude,longitude))throw Error('Invalid location.')
  const {daily}=await request('https://api.open-meteo.com/v1/forecast',{
    latitude:String(latitude),longitude:String(longitude),timezone:'auto',forecast_days:'16',
    daily:'apparent_temperature_max,precipitation_probability_max'
  })
  const result:Record<string,{feels:number,wet:boolean}>={}
  if(!Array.isArray(daily?.time))throw Error('No daily forecast.')
  daily.time.forEach((date:string,i:number)=>{
    const high=daily.apparent_temperature_max?.[i],rain=daily.precipitation_probability_max?.[i]
    if(Number.isFinite(high)&&Number.isFinite(rain))result[date]={feels:rounded(high),wet:rain>=50}
  })
  return result
}
