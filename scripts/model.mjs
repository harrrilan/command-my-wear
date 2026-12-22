import {createHash} from 'node:crypto'
import {writeFile,mkdir} from 'node:fs/promises'
const url='https://huggingface.co/briaai/RMBG-1.4/resolve/da1d078376e6691105a5530a374a010627fc60b5/onnx/model_quantized.onnx'
const response=await fetch(url)
if(!response.ok) throw Error('Model download failed: '+response.status)
const data=Buffer.from(await response.arrayBuffer())
if(createHash('sha256').update(data).digest('hex')!=='a6648479275dfd0ede0f3a8abc20aa5c437b394681b05e5af6d268250aaf40f3') throw Error('Unexpected model file')
await mkdir('public/models',{recursive:true})
await writeFile('public/models/rmbg.onnx',data)
console.log('Local model ready')
