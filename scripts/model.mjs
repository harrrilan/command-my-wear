import {createHash} from 'node:crypto'
import {writeFile,mkdir} from 'node:fs/promises'
import {modelUrl,modelHash} from '../src/model.ts'
const response=await fetch(modelUrl)
if(!response.ok) throw Error('Model download failed: '+response.status)
const data=Buffer.from(await response.arrayBuffer())
if(createHash('sha256').update(data).digest('hex')!==modelHash) throw Error('Unexpected model file')
await mkdir('public/models',{recursive:true})
await writeFile('public/models/rmbg.onnx',data)
console.log('Local model ready')
