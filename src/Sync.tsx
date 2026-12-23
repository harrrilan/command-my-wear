import {useEffect,useState} from 'react'
import {autoKey,SyncConflict,client,loginResult,readCloud,transfer,type Snapshot} from './cloud'
import './sync.css'

type SyncProps={count:number,processing:boolean,active:boolean,changes:unknown,onTransfer:(busy:boolean)=>void}

export function Sync({count,processing,active,changes,onTransfer}:SyncProps){
  const [email,setEmail]=useState('')
  const [sent,setSent]=useState(false)
  const [remaining,setRemaining]=useState(0)
  useEffect(()=>{
    if(!remaining)return
    const timer=setTimeout(()=>setRemaining(remaining-1),1000)
    return ()=>clearTimeout(timer)
  },[remaining])
  useEffect(()=>{
    loginResult?.then(ok=>{if(!ok)setMessage('Link expired or opened in another browser. Request a new email on this device.')})
  },[])
  const [message,setMessage]=useState('')
  const [busy,work]=useState(false)
  const [uid,user]=useState('')
  const [cloud,setCloud]=useState<Snapshot|null>()
  const [reload,refresh]=useState(0)
  const [enabledFor,enable]=useState('')
  const [wake,check]=useState(0)
  const ready=cloud!==undefined
  const automatic=!!uid&&enabledFor===uid
  const [action,setAction]=useState<'upload'|'download'>()
  useEffect(()=>{
    const listener=client?.auth.onAuthStateChange((_,session)=>{
      if(session){setSent(false);setEmail('');setRemaining(0)}
      user(session?.user.id||'')
    })
    return ()=>listener?.data.subscription.unsubscribe()
  },[])
  useEffect(()=>{
    setCloud(undefined);setAction(undefined);enable('')
    if(!uid)return
    let current=true
    setMessage('Checking private storage…')
    readCloud(uid).then(snapshot=>{if(current){setCloud(snapshot);enable(localStorage.getItem(autoKey(uid))==='on'?uid:'');setMessage('')}})
      .catch(e=>{if(current)setMessage(e.message)})
    return ()=>{current=false}
  },[uid,reload])
  function toggle(enabled:boolean){
    if(enabled)localStorage.setItem(autoKey(uid),'on')
    else localStorage.removeItem(autoKey(uid))
    enable(enabled?uid:'')
    setMessage('')
  }
  useEffect(()=>{
    if(!uid)return
    function resume(){
      if(!ready)refresh(n=>n+1)
      else check(n=>n+1)
    }
    function changed(e:StorageEvent){
      if(e.key===autoKey(uid))enable(e.newValue==='on'?uid:'')
    }
    document.addEventListener('close',resume,true)
    window.addEventListener('focus',resume)
    window.addEventListener('online',resume)
    window.addEventListener('storage',changed)
    return ()=>{
      document.removeEventListener('close',resume,true)
      window.removeEventListener('focus',resume)
      window.removeEventListener('online',resume)
      window.removeEventListener('storage',changed)
    }
  },[uid,ready])
  useEffect(()=>{
    if(!automatic||!ready||processing||action)return
    const timer=setTimeout(()=>{
      if(!document.hidden&&!document.querySelector('dialog[open], [role="dialog"]'))void sync('auto')
    },800)
    return ()=>clearTimeout(timer)
  },[automatic,uid,ready,processing,action,changes,wake,active])
  async function sendEmail(){
    if(!client||busy||remaining)return
    work(true);setMessage('')
    try{
      const {error}=await client.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:location.origin+'/'}})
      if(error){
        setMessage(error.status===429?'Too many requests. Wait before trying again.':'Could not send email. Check your address and try again.')
        return
      }
      setSent(true);setRemaining(60)
    }catch{setMessage('Check your connection and try again.')}
    finally{work(false)}
  }
  async function verify(token:string){
    if(!client||busy)return
    work(true);setMessage('')
    try{
      const {data,error}=await client.auth.verifyOtp({email:email.trim(),token,type:'email'})
      if(error||!data.session)setMessage('Invalid or expired code. Use the latest email or request another.')
    }catch{setMessage('Check your connection and try again.')}
    finally{work(false)}
  }
  async function sync(direction:'auto'|'upload'|'download'){
    if(busy||processing)return
    work(true);onTransfer(true);setMessage('Checking for changes…')
    try{
      const result=await transfer(uid,direction,cloud?.revision||0,setMessage)
      if(result==='download'){location.reload();return}
      if(result==='upload')setCloud(await readCloud(uid))
      setMessage(result==='upload'?'Your wardrobe is saved privately.':'Up to date.')
    }catch(e){
      const pause=automatic&&e instanceof SyncConflict
      if(pause)toggle(false)
      setMessage((pause?'Automatic sync paused. ':'')+(e instanceof Error?e.message:'Sync failed. Check your connection.'))
    }finally{work(false);onTransfer(false);setAction(undefined)}
  }
  return <section className="sync">
    <div className="syncIntro">
      <h2>One wardrobe, <br/>two devices.</h2>
      <p>Choose how to keep your wardrobe up to date on this device.</p>
      <div className="deviceNote"><b>On this device</b><p>{count} personal {count===1?'piece':'pieces'} · Sample looks excluded</p></div>
    </div>
    <div className="syncForm">
      {uid?<><h2>Private cloud copy</h2>
        {processing?<p role="status">Preparing your wardrobe. Transfers will be available when it’s ready.</p>:cloud!==undefined&&<>
          <p>{cloud?cloud.payload.items.length+(cloud.payload.items.length===1?' piece':' pieces')+' · Version '+cloud.revision+' · '+new Date(cloud.updated_at).toLocaleString():'No backup yet. Start on the device with your clothes.'}</p>
          <p>Sync includes original photos (including any embedded location data), cutouts, garment details, style ratings, bookmarks and wear history. Use a trusted device. Signing out leaves local copies here.</p>
          {action?<><p>{action==='upload'?'Save this device’s wardrobe to Supabase and replace its previous cloud version?':'Replace this browser’s synced wardrobe with the cloud copy?'}</p>
            <button className="primary" disabled={busy} onClick={()=>sync(action)}>{action==='upload'?'Confirm upload':'Confirm download'}</button>
            <button className="link" disabled={busy} onClick={()=>setAction(undefined)}>Cancel</button></>:<>
            <label className="autoSync"><input type="checkbox" disabled={busy} checked={automatic} onChange={e=>toggle(e.target.checked)} aria-describedby="autoScope"/>Automatic sync</label>
            <p id="autoScope">Allow this browser to upload now and after edits, including original photos with EXIF location data, and replace an unchanged local copy with newer cloud versions when you return. Removing pieces from the cloud requires manual upload.</p>
            <button className="primary" disabled={busy||(!count&&!cloud)} onClick={()=>setAction('upload')}>Upload this wardrobe</button>
            {cloud&&<button className="link" disabled={busy} onClick={()=>setAction('download')}>Download cloud copy</button>}
          </>}
        </>}
        <p role="status">{message}</p>
        <div className="tools">
          <button className="link" disabled={busy} onClick={()=>refresh(reload+1)}>Refresh</button>
          <button className="link" disabled={busy} onClick={async()=>{
            toggle(false)
            const res=await client!.auth.signOut({scope:'local'})
            setMessage(res.error?'Sign out failed. Please retry.':'Signed out. Local pieces remain on this device.')
          }}>Sign out</button>
        </div>
      </>:<>
      {sent?<><h2>Check your email</h2>
        <p>Open the link sent to <b>{email}</b> in this browser. If you received a code, enter it here.</p>
        <form key="verify" onSubmit={e=>{
          e.preventDefault()
          const input=e.currentTarget.elements.namedItem('code') as HTMLInputElement
          void verify(input.value)
          input.value=''
        }}>
          <label>One-time code<input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" required disabled={busy}/></label>
          <button className="primary" disabled={busy}>Verify code</button>
        </form>
        <button className="link" disabled={busy||!!remaining} onClick={sendEmail}>{remaining?'Resend in '+remaining+'s':'Resend email'}</button>
        <button className="link" disabled={busy} onClick={()=>{setSent(false);setRemaining(0);setMessage('')}}>Change email</button>
      </>:<><h2>Sign in with email</h2>
        <p>No password needed. Photos stay on this device until you choose to upload them.</p>
        <form key="send" onSubmit={e=>{e.preventDefault();void sendEmail()}}>
          <label>Email<input autoComplete="email" name="email" type="email" required disabled={busy} value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <button className="primary" disabled={!client||busy}>{busy?'Sending…':'Send sign-in email'}</button>
        </form>
      </>}
      <p role="status">{client?message:'Cloud sync is not configured on this build.'}</p>
      </>}
    </div>
  </section>
}
