import {useEffect,useRef,useState} from 'react'

type Point=[number,number]
export function Cleanup({source,finish}:{source:Blob,finish:(blob?:Blob)=>void}){
  const ref=useRef<HTMLCanvasElement>(null)
  const [points,setPoints]=useState<Point[]>([])
  const [ready,setReady]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    const canvas=ref.current!
    createImageBitmap(source).then(bitmap=>{
      canvas.width=canvas.height=bitmap.width
      canvas.getContext('2d')!.drawImage(bitmap,0,0)
      bitmap.close()
      setReady(true)
    }).catch(()=>setError('Could not open the cutout.'))
  },[source])
  function erase(){
    const canvas=ref.current!,ctx=canvas.getContext('2d')!
    ctx.save()
    ctx.globalCompositeOperation='destination-out'
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x*canvas.width,y*canvas.height)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    setPoints([])
  }
  function apply(){
    const canvas=ref.current!,n=canvas.width
    const {data}=canvas.getContext('2d')!.getImageData(0,0,n,n)
    let l=n,t=n,r=0,b=0
    for(let i=0;i<n*n;i++){
      if(data[i*4+3]<120)continue
      const x=i%n,y=Math.floor(i/n)
      l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
    }
    if(l>=r||t>=b){setError('No visible piece left. Cancel to start over.');return}
    const out=document.createElement('canvas')
    out.width=out.height=n
    const scale=n/(1.12*Math.max(r-l+1,b-t+1))
    out.getContext('2d')!.drawImage(canvas,(n-scale*(l+r+1))/2,(n-scale*(t+b+1))/2,n*scale,n*scale)
    out.toBlob(blob=>blob?finish(blob):setError('Preview failed. Try again.'))
  }
  return <div className="cleanup">
    <h2>Clean edges</h2>
    <p>Tap around an unwanted area, then erase it. Work on the unrotated cutout.</p>
    <div className="surface" onClick={e=>{
      const box=e.currentTarget.getBoundingClientRect()
      setPoints([...points,[(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height]])
    }}>
      <canvas ref={ref}/>
      <svg viewBox="0 0 1000 1000"><polygon points={points.map(([x,y])=>[1000*x,1000*y].join(',')).join(' ')}/>
      {points.map(([x,y],i)=><circle key={i} cx={1000*x} cy={1000*y} r="7"/>)}</svg>
    </div>
    <div className="tools">
      <button disabled={!points.length} onClick={()=>setPoints(points.slice(0,-1))}>Undo point</button>
      <button disabled={!ready||points.length<3} onClick={erase}>Erase selection</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="action"><button onClick={()=>finish()}>Cancel</button><button className="primary" disabled={!ready||!!points.length} onClick={apply}>Apply cleanup</button></div>
  </div>
}
