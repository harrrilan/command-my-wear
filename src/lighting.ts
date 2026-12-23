export type Preset='Natural'|'Studio'|'Catalog'
const strength={Natural:.58,Studio:.94,Catalog:1}
const clamp=(x:number)=>Math.max(0,Math.min(1,x))

// Estimate the fabric under soft lighting from the opaque pixels. A small
// weighted grid keeps the blur independent of transparent canvas padding.
export function enhance({width:w,height:h,data}:ImageData,preset:Preset){
  const hist=Array.from({length:3},()=>new Uint32Array(256))
  let n=0
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]<220)continue
    n++
    for(let c=0;c<3;c++)hist[c][data[i+c]]++
  }
  if(!n)return
  const target=hist.map(bins=>{
    let count=0
    return bins.findIndex(v=>(count+=v)>=n*.62)
  })
  const mid=(target[0]+2*target[1]+target[2])/4
  if(mid<20)return
  const cell=Math.max(2,Math.round(Math.max(w,h)/160))
  const cols=Math.ceil(w/cell),rows=Math.ceil(h/cell)
  const grid=new Float32Array(rows*cols*4)
  const weight=(p:number)=>{
    const light=(data[p]+2*data[p+1]+data[p+2])/4
    const chroma=Math.max(Math.abs(data[p]-data[p+1]-target[0]+target[1]),
      Math.abs(data[p+2]-data[p+1]-target[2]+target[1]))
    return clamp((light/mid-.04)*7)*clamp((1.65-light/mid)*4)*
      clamp((250-light)/20)*clamp((50-chroma)/24)
  }
  let supported=0
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
    if(data[p+3]<220)continue
    const a=weight(p)
    supported+=a
    const j=4*(Math.floor(y/cell)*cols+Math.floor(x/cell))
    for(let c=0;c<3;c++)grid[j+c]+=data[p+c]*a
    grid[j+3]+=a
  }
  // Avoid flattening multi-colour prints and very dark or clipped images.
  if(supported<n*.65)return
  const tmp=new Float32Array(grid.length)
  for(let pass=0;pass<3;pass++){
    for(let j=0;j<grid.length;j++){
      const x=(j>>2)%cols
      tmp[j]=(grid[x?j-4:j]+2*grid[j]+grid[x<cols-1?j+4:j])/4
    }
    const stride=cols*4
    for(let j=0;j<grid.length;j++){
      grid[j]=(tmp[j>=stride?j-stride:j]+2*tmp[j]+tmp[j+stride<grid.length?j+stride:j])/4
    }
  }
  for(let j=0;j<grid.length;j+=4){
    const a=grid[j+3]
    if(!a)continue
    for(let c=0;c<3;c++){
      const value=grid[j+c]/a
      grid[j+c]=Math.max(-32,Math.min(64,target[c]-value))
    }
  }
  for(let y=0,p=0;y<h;y++){
    const fy=Math.max(0,(y+.5)/cell-.5),iy=Math.floor(fy),v=fy-iy
    for(let x=0;x<w;x++,p+=4){
      if(!data[p+3])continue
      const amount=weight(p)*strength[preset]
      if(!amount)continue
      const fx=Math.max(0,(x+.5)/cell-.5),ix=Math.floor(fx),u=fx-ix
      const j=(iy*cols+ix)*4,right=ix<cols-1?4:0,down=iy<rows-1?cols*4:0
      for(let c=0;c<3;c++){
        const a=j+c,b=a+down
        const delta=(grid[a]*(1-u)+grid[a+right]*u)*(1-v)+(grid[b]*(1-u)+grid[b+right]*u)*v
        const lift=amount*delta
        data[p+c]+=lift
      }
    }
  }
  if(preset==='Catalog')softenCreases(data,w,h)
}

// Reduce mid-scale shading but leave high-frequency weave and strong edges.
// Integral images let us compare two neighbourhoods in constant time per pixel.
function softenCreases(data:Uint8ClampedArray,w:number,h:number){
  const stride=w+1
  const sum=new Float64Array(stride*(h+1))
  const protectedPixels=new Uint32Array(sum.length)
  const light=(i:number)=>(data[i]+2*data[i+1]+data[i+2])/4
  for(let y=0,p=0;y<h;y++){
    let total=0,edges=0
    for(let x=0;x<w;x++,p+=4){
      const v=light(p)
      total+=v
      if(data[p+3]<230||x&&Math.abs(v-light(p-4))>24||y&&Math.abs(v-light(p-4*w))>24)edges++
      const j=(y+1)*stride+x+1
      sum[j]=sum[j-stride]+total
      protectedPixels[j]=protectedPixels[j-stride]+edges
    }
  }
  function box(a:Float64Array|Uint32Array,j:number,r:number){
    const lo=j-r*stride,hi=j+(r+1)*stride
    return a[hi+r+1]-a[hi-r]-a[lo+r+1]+a[lo-r]
  }
  const scale=Math.max(w,h)
  const near=Math.max(3,Math.round(scale/640))
  const far=Math.max(4,Math.round(scale/54))
  const guard=Math.max(far,Math.round(scale/32))
  for(let y=far;y<h-far;y++)for(let x=far;x<w-far;x++){
    const j=y*stride+x,p=4*(y*w+x)
    if(data[p+3]<230||box(protectedPixels,j,far))continue
    const fine=box(sum,j,near)/(2*near+1)**2
    const broad=box(sum,j,far)/(2*far+1)**2
    const diff=broad-fine
    const strength=clamp((24-Math.abs(diff))/11)
    const seam=x>=guard&&x<w-guard&&y>=guard&&y<h-guard&&box(protectedPixels,j,guard)>0
    const correction=diff*strength*(seam ? .35 : .92)
    for(let c=0;c<3;c++)data[p+c]+=correction
  }
}
