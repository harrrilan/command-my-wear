import {enhance,type Preset} from './lighting'

self.onmessage=async({data}:{data:{source:Blob,preset:Preset}})=>{
  try{
    const bitmap=await createImageBitmap(data.source)
    const canvas=new OffscreenCanvas(bitmap.width,bitmap.height)
    const ctx=canvas.getContext('2d')!
    ctx.drawImage(bitmap,0,0)
    bitmap.close()
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
    enhance(pixels,data.preset)
    ctx.putImageData(pixels,0,0)
    self.postMessage(await canvas.convertToBlob({type:'image/png'}))
  }catch{self.postMessage(null)}
}
