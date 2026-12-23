// Fetch directly from the publisher for personal, non-commercial use.
// Only verified weights enter the cache. No photo is included in this request.
export const modelUrl='https://huggingface.co/briaai/RMBG-1.4/resolve/da1d078376e6691105a5530a374a010627fc60b5/onnx/model_quantized.onnx'
export const modelHash='a6648479275dfd0ede0f3a8abc20aa5c437b394681b05e5af6d268250aaf40f3'

async function verified(response:Response){
  if(!response.ok)return
  const bytes=await response.arrayBuffer()
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===modelHash)return new Uint8Array(bytes)
}

export async function loadModel(){
  let cache:Cache|undefined
  if(typeof caches!=='undefined'){
    try{
      cache=await caches.open('wardrobe-model-v1')
      const hit=await cache.match(modelUrl)
      const bytes=hit&&await verified(hit)
      if(bytes)return bytes
    }catch{ /* Private browsing may restrict cache access. */ }
  }
  const response=await fetch(modelUrl,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(90000)})
  const bytes=await verified(response)
  if(!bytes)throw Error('Model unavailable or invalid')
  try{await cache?.put(modelUrl,new Response(bytes))}catch{ /* Still usable in memory. */ }
  return bytes
}
