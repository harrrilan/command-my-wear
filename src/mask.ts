// Approximate names are suggestions. Keep any color supplied by the owner.
function colorName(r:number,g:number,b:number) {
  const high=Math.max(r,g,b), low=Math.min(r,g,b), span=high-low
  if(high<46) return 'Black'
  if(span<Math.max(14,high*.095)) {
    if(low>218) return r>b+6?'Ivory':'White'
    return high<85?'Charcoal':'Gray'
  }
  const hue=(360+60*(high===r?(g-b)/span:high===g?2+(b-r)/span:4+(r-g)/span))%360
  if(hue<15||hue>=340) return high<130?'Burgundy':low>105?'Pink':'Red'
  if(hue<48) return low>125?'Beige':high<170||span<80?'Brown':'Orange'
  if(hue<70) return high<170?'Olive':'Yellow'
  if(hue<165) return hue<90&&high<170?'Olive':'Green'
  if(hue<193) return 'Teal'
  if(hue<255) return high<115?'Navy':'Blue'
  return 'Purple'
}

// The input is a cutout. Exclude the translucent halo and tally name bins
// so that small lighting changes across a fold still vote for the same color.
export function dominantColor({data}:ImageData):string {
  const counts=new Map<string,number>()
  for(let p=0;p<data.length;p+=4) {
    if(data[p+3]<190) continue
    const name=colorName(data[p],data[p+1],data[p+2])
    counts.set(name,(counts.get(name)??0)+1)
  }
  return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]??''
}
