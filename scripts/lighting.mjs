import assert from 'node:assert/strict'
import {enhance} from '../src/lighting.ts'

const width=320,height=288
const offset=(x,y)=>4*(y*width+x)
function fabric(dark=false){
  const data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const edge=Math.min(x-20,width-21-x,y-16,height-17-y)
    if(edge<0)continue
    // Sloping light, a diffuse phone shadow, a white label and fine ridges.
    const shadow=Math.exp(-(((x-210)/41)**2+((y-178)/59)**2))
    const weave=x%8<4?5:-5
    const v=dark?11+weave:136-x*.13-54*shadow+weave
    const label=x>=148&&x<172&&y>=35&&y<45
    data.set(label?[250,250,250,255]:[v+7,v,v+3,edge?255:105],offset(x,y))
  }
  return {width,height,data}
}

// Compare equal-sized patches spanning two full weave cycles.
function mean({data},x,y){
  let sum=0
  for(let j=y-8;j<y+8;j++)for(let i=x-8;i<x+8;i++)sum+=data[offset(i,j)+1]
  return sum/256
}
const slope=image=>Math.abs(mean(image,56,72)-mean(image,264,72))
const shadow=image=>Math.abs(mean(image,210,72)-mean(image,210,178))
const raw=fabric()
for(const preset of ['Natural','Studio','Catalog']){
  const result=fabric()
  enhance(result,preset)
  const {data}=result
  assert.ok(slope(result)<slope(raw),preset+' reduces broad uneven lighting')
  assert.ok(shadow(result)<shadow(raw),preset+' reduces the localized shadow')
  for(let i=3;i<data.length;i+=4)assert.equal(data[i],raw.data[i],preset+' preserves alpha')
  const label=offset(160,40)
  assert.ok(data.slice(label,label+3).every(c=>c>=240),preset+' retains white label')
  assert.ok(data[offset(210,178)+1]-data[offset(214,178)+1]>=4,preset+' retains weave contrast')
  const dark=fabric(true)
  const original=dark.data.slice()
  enhance(dark,preset)
  assert.deepEqual(dark.data,original,preset+' leaves near-black fabric alone')
  console.log(preset,'gradient',slope(raw).toFixed(1),'→',slope(result).toFixed(1),
    'shadow',shadow(raw).toFixed(1),'→',shadow(result).toFixed(1))
}

// Mid-scale creases should be reduced more than the fine weave.
function crease(preset){
  const w=720,data=new Uint8ClampedArray(w*w*4)
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const v=125-16*Math.exp(-(((x-360)/5)**2))
    data.set([v,v,v,255],4*(y*w+x))
  }
  enhance({data,width:w,height:w},preset)
  return data[4*(360*w+378)]-data[4*(360*w+360)]
}
const studio=crease('Studio'),catalog=crease('Catalog')
assert.ok(studio>0&&Math.abs(catalog)<studio*.65,'Catalog softens a wrinkle while Studio leaves relief')
console.log('Crease contrast, Studio to Catalog',studio,catalog)
