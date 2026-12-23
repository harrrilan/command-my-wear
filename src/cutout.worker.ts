import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import mjs from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import wasm from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'
import {loadModel} from './model'
import { dominantColor } from './mask'

env.wasm.numThreads=1
env.wasm.wasmPaths={mjs:new URL(mjs,self.location.origin).href,wasm:new URL(wasm,self.location.origin).href}
let model:InferenceSession|undefined

async function processPhoto(photo:Blob,model:InferenceSession){

  const size=1024, area=size*size
  const bitmap=await createImageBitmap(photo)
  const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height))
  const w=Math.round(bitmap.width*scale),h=Math.round(bitmap.height*scale)
  const canvas=new OffscreenCanvas(size,size)
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(bitmap,0,0,size,size)
  const image=ctx.getImageData(0,0,size,size)
  const input=new Float32Array(area*3)
  for(let i=0;i<area;i++){
    for(let c=0;c<3;c++) input[c*area+i]=image.data[i*4+c]/255-.5
  }
  const key=model.outputNames[0]
  const outputs=await model.run({[model.inputNames[0]]:new Tensor('float32',input,[1,3,size,size])},[key])
  const mask=outputs[key].data as Float32Array
  let minX=size,minY=size,maxX=-1,maxY=-1
  for(let i=0;i<area;i++){
    const opacity=Math.min(1,Math.max(0,(mask[i]-.1)/.8))
    image.data[i*4+3]=opacity*255
    if(opacity<.35) continue
    const x=i%size,y=Math.floor(i/size)
    minX=Math.min(minX,x);minY=Math.min(minY,y)
    maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
  }
  if(maxX<=minX||maxY<=minY) throw Error('No foreground detected')
  ctx.putImageData(image,0,0)
  const side=Math.ceil(Math.max((maxX-minX+1)*w,(maxY-minY+1)*h)/size*1.12)
  const target=new OffscreenCanvas(side,side)
  const out=target.getContext('2d')!
  const x=(side-(maxX+minX+1)*w/size)/2,y=(side-(maxY+minY+1)*h/size)/2
  out.drawImage(bitmap,x,y,w,h)
  bitmap.close()
  out.globalCompositeOperation='destination-in'
  out.drawImage(canvas,x,y,w,h)
  return {cutout:await target.convertToBlob({type:'image/png'}),suggestion:dominantColor(image)}
}

self.onmessage=async ({data})=>{
  try {
    if(!model){
      model=import.meta.env.DEV
        ?await InferenceSession.create('/models/rmbg.onnx',{executionProviders:['wasm']})
        :await InferenceSession.create(await loadModel(),{executionProviders:['wasm']})
    }
    self.postMessage(await processPhoto(data,model))
  }
  catch(error){ console.warn('Local processing failed',error);self.postMessage(model?null:'unavailable') }
}
