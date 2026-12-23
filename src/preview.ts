import type {Preset} from './lighting'

// Only one full-size canvas at a time. A new edge edit creates a new Blob.
const cache=new WeakMap<Blob,Map<Preset,Promise<Blob>>>()
let queue=Promise.resolve()
export function preview(source:Blob,preset:Preset){
  let versions=cache.get(source)
  if(!versions){versions=new Map();cache.set(source,versions)}
  const existing=versions.get(preset)
  if(existing)return existing
  const result=queue.then(()=>new Promise<Blob>((resolve,reject)=>{
    const worker=new Worker(new URL('./lighting.worker.ts',import.meta.url),{type:'module'})
    const timeout=setTimeout(()=>finish(null),20000)
    function finish(blob:Blob|null){
      clearTimeout(timeout)
      worker.terminate()
      if(blob)resolve(blob)
      else reject(Error('Unable to adjust lighting'))
    }
    worker.onmessage=e=>finish(e.data)
    worker.onerror=()=>finish(null)
    worker.postMessage({source,preset})
  }))
  queue=result.then(()=>{},()=>{versions.delete(preset)})
  versions.set(preset,result)
  return result
}
