const fs=require('fs'),{Resvg}=require('@resvg/resvg-js')
const source=fs.readFileSync('icon.svg','utf8')
function draw(size){
let s=size<33?source.replace(/<g id="detail">[\s\S]*?<\/g>/g,'').replace('id="mark"','id="mark" transform="translate(-67 -63) scale(1.125)"'):source
return new Resvg(s,{fitTo:{mode:'width',value:size}}).render().asPng()
}
const sizes=[16,20,24,32,40,48,64,96,128,256],header=Buffer.alloc(6+16*sizes.length)
header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
let pos=header.length
const blocks=sizes.map((size,i)=>{
let b=draw(size),offset=6+i*16
header[offset]=header[offset+1]=size%256
header.writeUInt16LE(1,offset+4)
header.writeUInt16LE(32,offset+6)
header.writeUInt32LE(b.length,offset+8)
header.writeUInt32LE(pos,offset+12);pos+=b.length
return b})
fs.writeFileSync('Relay.ico',Buffer.concat([header,...blocks]))
fs.writeFileSync('icon.png',draw(1024))
fs.writeFileSync('small.png',draw(32))
fs.writeFileSync('medium.png',draw(256))


