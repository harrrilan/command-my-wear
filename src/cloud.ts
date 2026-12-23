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

type RemoteItem=Omit<Garment,'photo'|'cutout'>&{photo:string,cutout?:string,photoHash?:string,cutoutHash?:string}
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

async function digest(bytes:BufferSource){
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash)).join('-')
}

// Hash one file at a time so a large wardrobe never needs to fit in memory.
async function inspect(items:Garment[]){
  const preferences=settings()
  const hashes=new Map<string,{photoHash:string,cutoutHash?:string}>()
  for(const {id,photo,cutout} of items){
    hashes.set(id,{photoHash:await digest(await photo.arrayBuffer()),cutoutHash:cutout?await digest(await cutout.arrayBuffer()):undefined})
  }
  const text=JSON.stringify({...preferences,items:items.map(({photo,cutout,...info})=>[info,photo.size,cutout?.size])})
  const signature=await digest(new TextEncoder().encode(text))
  const assets=await digest(new TextEncoder().encode(JSON.stringify([...hashes])))
  return {signature,assets,hashes,preferences}
}

export class SyncConflict extends Error {}
export const autoKey=(uid:string)=>'autoSync:'+uid

export async function transfer(uid:string,action:'upload'|'download'|'auto',expected:number,report:(s:string)=>void){
  const cloud=await readCloud(uid)
  const revision=cloud?.revision||0
  const automatic=action==='auto'
  if(!automatic&&revision!==expected)throw Error('Cloud copy changed. Refresh before syncing.')
  const baseKey='synced:'+uid
  const baseline=localStorage.getItem(baseKey)
  const base=JSON.parse(baseline||'null')
  const local=await listGarments()
  const {signature,assets,hashes,preferences}=await inspect(local)
  const empty=!local.length&&!preferences.bookmarks.length&&!preferences.wearLog.length&&!Object.keys(preferences.styleVotes).length
  const clean=base?.signature===signature&&(!base.assets||base.assets===assets)
  function guard(){
    if(localStorage.getItem(baseKey)!==baseline)throw Error('Another tab synced. Refresh to check.')
    if(automatic&&(localStorage.getItem(autoKey(uid))!=='on'||document.querySelector('dialog[open], [role="dialog"]')))throw Error('Sync interrupted. Refresh to try again.')
  }
  guard()
  if(automatic){
    if(base&&!base.assets)throw new SyncConflict('Confirm a manual sync once before turning on automatic sync.')
    if((base?.revision||0)!==revision){
      if(!cloud||!(base?clean:empty))throw new SyncConflict('Both copies have changes. No edits were overwritten.')
      action='download'
    }else{
      if(clean||(!cloud&&empty))return 'unchanged'
      if(cloud?.payload.items.some(remote=>!hashes.has(remote.id)))throw new SyncConflict('Confirm an upload to remove pieces from the cloud.')
      action='upload'
    }
  }
  const files=client!.storage.from(bucket)
  if(action==='download'){
    if(!cloud)throw Error('No cloud copy found.')
    if(!empty&&!clean)throw Error('This device has independent edits. Download blocked to protect them. Use an empty browser profile for a separate copy.')
    const download=async(path:string,expectedHash?:string)=>{
      if(!path.startsWith(uid+'/'))throw Error('Invalid file reference.')
      const {data,error}=await files.download(path)
      if(error||!data||expectedHash&&await digest(await data.arrayBuffer())!==expectedHash)throw Error('Download interrupted. Your local wardrobe is unchanged.')
      return data
    }
    const {items,bookmarks,styleVotes,wearLog}=cloud.payload
    const ready:Garment[]=[]
    for(const {photo,cutout,photoHash,cutoutHash,...info} of items){
      report('Downloading piece '+(ready.length+1)+' of '+items.length+'…')
      ready.push({...info,photo:await download(photo,photoHash),cutout:cutout?await download(cutout,cutoutHash):undefined})
    }
    if((await readCloud(uid))?.revision!==revision)throw Error('Cloud copy changed. Refresh before syncing.')
    const latest=await inspect(await listGarments())
    if(latest.signature!==signature||latest.assets!==assets||JSON.stringify(settings())!==JSON.stringify(preferences))throw Error('Local changes detected. Download stopped.')
    guard()
    const samples:string[]=JSON.parse(localStorage.getItem('bookmarks')||'[]')
    await replaceGarments(ready)
    for(const [k,v] of Object.entries({bookmarks:[...samples.filter(id=>!id.includes('/')),...bookmarks],styleVotes,wearLog}))localStorage.setItem(k,JSON.stringify(v))
    const saved=await inspect(await listGarments())
    localStorage.setItem(baseKey,JSON.stringify({revision,signature:saved.signature,assets:saved.assets}))
    return 'download'
  }
  if(cloud&&base?.revision!==revision)throw Error('A newer or independent cloud copy exists. Download it first. No changes uploaded.')
  const payload:Payload={items:[],...preferences}
  const upload=async(blob:Blob)=>{
    guard()
    const path=uid+'/'+crypto.randomUUID()
    const {error}=await files.upload(path,blob,{contentType:blob.type})
    if(error)throw Error('Image upload interrupted. The previous cloud copy is still active.')
    return path
  }
  for(const {photo,cutout,...info} of local){
    report('Uploading piece '+(payload.items.length+1)+' of '+local.length+'…')
    const previous=cloud?.payload.items.find(item=>item.id===info.id)
    const hashesForItem=hashes.get(info.id)!
    payload.items.push({...info,...hashesForItem,
      photo:previous?.photoHash===hashesForItem.photoHash?previous.photo:await upload(photo),
      cutout:cutout?(previous?.cutout&&previous.cutoutHash===hashesForItem.cutoutHash?previous.cutout:await upload(cutout)):undefined})
  }
  guard()
  const row={owner_id:uid,revision:revision+1,payload}
  const query=cloud?client!.from(table).update(row).eq('owner_id',uid).eq('revision',revision):client!.from(table).insert(row)
  const {error}=await query.select('revision').single()
  if(error)throw new SyncConflict('Cloud update not confirmed. Refresh to check its version.')
  localStorage.setItem(baseKey,JSON.stringify({revision:revision+1,signature,assets}))
  if(cloud){
    const used=new Set(payload.items.flatMap(item=>[item.photo,item.cutout]))
    const obsolete=cloud.payload.items.flatMap(item=>[item.photo,item.cutout]).filter((p):p is string=>!!p&&!used.has(p))
    if(obsolete.length&&(await files.remove(obsolete)).error)throw Error('Saved, but some older cloud files could not be removed. Refresh to check.')
  }
  return 'upload'
}
