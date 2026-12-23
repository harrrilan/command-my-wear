import {createClient} from '@supabase/supabase-js'
import {listGarments,replaceGarments,type Garment} from './storage'
import {loadHistory,type Wear} from './wear'
import type {Votes} from './looks'

const url=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const client=url&&key?createClient(url,key,{auth:{detectSessionInUrl:false,flowType:"pkce"}}):null

// Start once, even when React remounts Sync in development.
const params=new URLSearchParams(location.search)
const code=params.get('code')
export const authReturn=!!code||params.has('error')
if(authReturn)history.replaceState(null,'',location.pathname+'#sync')
export const loginResult=authReturn
  ? code&&client
    ? client.auth.exchangeCodeForSession(code).then(({data})=>!!data.session,()=>false)
    : Promise.resolve(false)
  : null

type RemoteItem=Omit<Garment,'photo'|'cutout'>&{photo:string,cutout?:string}
type Payload={items:RemoteItem[],styleVotes:Votes,wearLog:Wear[],bookmarks:string[]}
export type Snapshot={revision:number,payload:Payload,updated_at:string}
const table='wardrobe_snapshots'
const bucket='wardrobe-private'

export async function readCloud(uid:string){
  const allowed=await client!.rpc('can_sync_wardrobe')
  if(allowed.error||!allowed.data)throw Error('This account has no sync access. Use the verified owner email.')
  const {data,error}=await client!.from(table).select('payload,revision,updated_at').eq('owner_id',uid).maybeSingle()
  if(error)throw Error('Cannot read the cloud copy. Check your connection.')
  return data as Snapshot|null
}

function settings(){
  const bookmarks:string[]=JSON.parse(localStorage.getItem('bookmarks')||'[]')
  return {bookmarks:bookmarks.filter(id=>id.includes('/')),styleVotes:JSON.parse(localStorage.getItem('styleVotes')||'{}') as Votes,wearLog:loadHistory()}
}

async function fingerprint(items:Garment[]){
  const text=JSON.stringify({...settings(),items:items.map(({photo,cutout,...info})=>[info,photo.size,cutout?.size])})
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(hash)).join('-')
}

export async function transfer(uid:string,action:'upload'|'download',expected:number,report:(s:string)=>void){
  const cloud=await readCloud(uid)
  const revision=cloud?.revision||0
  if(revision!==expected)throw Error('Cloud copy changed. Refresh before syncing.')
  const local=await listGarments()
  const signature=await fingerprint(local)
  const baseKey='synced:'+uid
  const base=JSON.parse(localStorage.getItem(baseKey)||'null')
  const files=client!.storage.from(bucket)
  if(action==='download'){
    if(!cloud)throw Error('No cloud copy found.')
    const empty=!local.length&&!settings().bookmarks.length&&!settings().wearLog.length&&!Object.keys(settings().styleVotes).length
    if(!empty&&base?.signature!==signature)throw Error('This device has independent edits. Download blocked to protect them. Use an empty browser profile for a separate copy.')
    const download=async(path:string)=>{
      if(!path.startsWith(uid+'/'))throw Error('Invalid file reference.')
      const {data,error}=await files.download(path)
      if(error)throw Error('Download interrupted. Your local wardrobe is unchanged.')
      return data
    }
    const {items,bookmarks,styleVotes,wearLog}=cloud.payload
    const ready:Garment[]=[]
    for(const {photo,cutout,...info} of items){
      report('Downloading piece '+(ready.length+1)+' of '+items.length+'…')
      ready.push({...info,photo:await download(photo),cutout:cutout?await download(cutout):undefined})
    }
    if(await fingerprint(await listGarments())!==signature)throw Error('Local changes detected. Download stopped.')
    await replaceGarments(ready)
    for(const [k,v] of Object.entries({bookmarks,styleVotes,wearLog}))localStorage.setItem(k,JSON.stringify(v))
    localStorage.setItem(baseKey,JSON.stringify({revision,signature:await fingerprint(await listGarments())}))
    return
  }
  if(cloud&&base?.revision!==revision)throw Error('A newer or independent cloud copy exists. Download it first. No changes uploaded.')
  const payload:Payload={items:[],...settings()}
  const upload=async(blob:Blob)=>{
    const path=uid+'/'+crypto.randomUUID()
    const {error}=await files.upload(path,blob,{contentType:blob.type})
    if(error)throw Error('Image upload interrupted. The previous cloud copy is still active.')
    return path
  }
  for(const {photo,cutout,...info} of local){
    report('Uploading piece '+(payload.items.length+1)+' of '+local.length+'…')
    const previous=cloud?.payload.items.find(item=>item.id===info.id)
    // Originals are immutable for the lifetime of each garment ID.
    payload.items.push({...info,photo:previous?.photo||await upload(photo),cutout:cutout?await upload(cutout):undefined})
  }
  const row={owner_id:uid,revision:revision+1,payload}
  const query=cloud?client!.from(table).update(row).eq('owner_id',uid).eq('revision',revision):client!.from(table).insert(row)
  const {error}=await query.select('revision').single()
  if(error)throw Error('Cloud update not confirmed. Refresh to check its version.')
  localStorage.setItem(baseKey,JSON.stringify({revision:revision+1,signature}))
  if(cloud){
    const used=new Set(payload.items.map(item=>item.photo))
    const obsolete=cloud.payload.items.flatMap(item=>[item.photo,item.cutout]).filter((p):p is string=>!!p&&!used.has(p))
    if(obsolete.length&&(await files.remove(obsolete)).error)throw Error('Saved, but some older cloud files could not be removed. Refresh to check.')
  }
}
