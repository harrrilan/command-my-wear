import {useEffect,useState} from 'react'
import {client,readCloud,transfer,type Snapshot} from './cloud'
import './sync.css'

export function Sync({count}:{count:number}){
  const [create,setCreate]=useState(false)
  const [message,setMessage]=useState('')
  const [busy,work]=useState(false)
  const [uid,user]=useState('')
  const [cloud,setCloud]=useState<Snapshot|null>()
  const [reload,refresh]=useState(0)
  const [action,setAction]=useState<'upload'|'download'>()
  useEffect(()=>{
    const listener=client?.auth.onAuthStateChange((_,session)=>user(session?.user.id||''))
    return ()=>listener?.data.subscription.unsubscribe()
  },[])
  useEffect(()=>{
    setCloud(undefined);setAction(undefined)
    if(!uid)return
    let current=true
    setMessage('Checking private storage…')
    readCloud(uid).then(snapshot=>{if(current){setCloud(snapshot);setMessage('')}})
      .catch(e=>{if(current)setMessage(e.message)})
    return ()=>{current=false}
  },[uid,reload])
  async function sync(){
    if(!action||busy)return
    work(true)
    try{
      await transfer(uid,action,cloud?.revision||0,setMessage)
      if(action==='download'){location.reload();return}
      setCloud(await readCloud(uid))
      setMessage('Your wardrobe is saved privately.')
    }catch(e){setMessage(e instanceof Error?e.message:'Sync failed. Check your connection.')}
    finally{work(false);setAction(undefined)}
  }
  return <section className="sync">
    <div className="syncIntro">
      <h2>One wardrobe, <br/>two devices.</h2>
      <p>Save a private copy from your Mac, then open it on your phone.</p>
      <div className="deviceNote"><b>On this device</b><p>{count} personal {count===1?'piece':'pieces'} · Sample looks excluded</p></div>
    </div>
    <div className="syncForm">
      {uid?<><h2>Private cloud copy</h2>
        {cloud!==undefined&&<>
          <p>{cloud?cloud.payload.items.length+(cloud.payload.items.length===1?' piece':' pieces')+' · Version '+cloud.revision+' · '+new Date(cloud.updated_at).toLocaleString():'No backup yet. Start on the device with your clothes.'}</p>
          <p>Sync includes original photos, cutouts, garment details, style ratings, bookmarks and wear history. Use a trusted device. Signing out leaves local copies here.</p>
          {action?<><p>{action==='upload'?'Save this device’s wardrobe to Supabase and replace its previous cloud version?':'Replace this browser’s synced wardrobe with the cloud copy?'}</p>
            <button className="primary" disabled={busy} onClick={sync}>{action==='upload'?'Confirm upload':'Confirm download'}</button>
            <button className="link" disabled={busy} onClick={()=>setAction(undefined)}>Cancel</button></>:<>
            <button className="primary" disabled={busy||(!count&&!cloud)} onClick={()=>setAction('upload')}>Upload this wardrobe</button>
            {cloud&&<button className="link" disabled={busy} onClick={()=>setAction('download')}>Download cloud copy</button>}
          </>}
        </>}
        <p role="status">{message}</p>
        <div className="tools">
          <button className="link" disabled={busy} onClick={()=>refresh(reload+1)}>Refresh</button>
          <button className="link" disabled={busy} onClick={async()=>{
            const res=await client!.auth.signOut({scope:'local'})
            setMessage(res.error?'Sign out failed. Please retry.':'Signed out. Local pieces remain on this device.')
          }}>Sign out</button>
        </div>
      </>:<>
      <h2>{create?'Create your account':'Sign in'}</h2>
      <p>Signing in keeps your photos on this device until you choose to upload them.</p>
      <form onSubmit={async e=>{
        e.preventDefault()
        if(!client||busy)return
        const form=new FormData(e.currentTarget)
        const login={email:String(form.get('email')).trim(),password:String(form.get('password'))}
        work(true);setMessage('')
        try{
          const {error,data}=create?await client.auth.signUp({...login,options:{emailRedirectTo:location.origin+'/#sync'}}):await client.auth.signInWithPassword(login)
          if(error)throw error
          if(!data.session){setMessage('Confirm your account from the email, then return here to sign in, even if the confirmation link opens a different page.');setCreate(false)}
        }catch{setMessage('Could not sign in. Check your connection, email confirmation and password.')}
        finally{work(false)}
      }}>
        <label>Email<input autoComplete="email" name="email" type="email" required/></label>
        <label>Password<input autoComplete={create?'new-password':'current-password'} name="password" type="password" minLength={create?10:1} required/></label>
        <button className="primary" disabled={!client||busy}>{busy?'Please wait…':create?'Create account':'Sign in'}</button>
      </form>
      <button className="link" onClick={()=>{setCreate(!create);setMessage('')}}>{create?'Back to sign in':'Create an account'}</button>
      <p role="status">{client?message:'Cloud sync is not configured on this build.'}</p>
      </>}
    </div>
  </section>
}
