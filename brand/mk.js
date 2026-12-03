const opentype=require('opentype.js'),fs=require('fs');
const b=fs.readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff');const font=opentype.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
const word=(size)=>{let x=0,prev=null,d='';const sc=size/font.unitsPerEm;let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
 for(const ch of 'Glyon'){const g=font.charToGlyph(ch);if(prev)x+=font.getKerningValue(prev,g)*sc;const gp=g.getPath(x,0,size);d+=gp.toPathData(2);const b=gp.getBoundingBox();x1=Math.min(x1,b.x1);y1=Math.min(y1,b.y1);x2=Math.max(x2,b.x2);y2=Math.max(y2,b.y2);x+=g.advanceWidth*sc;prev=g}
 return {d,w:x2-x1,h:y2-y1,ox:-x1,oy:-y1}};
const W=word(200);
const DROP='M256 84C256 84 124 236 124 306A132 132 0 0 0 388 306C388 236 256 84 256 84Z';
const CURVE='M152 304C186 244 214 356 256 304S322 248 356 278';
const defs=(id)=>`<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a8063"/><stop offset="1" stop-color="#1c3a2a"/></linearGradient><linearGradient id="${id}dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#def3a0"/><stop offset="1" stop-color="#96c13a"/></linearGradient></defs>`;
const markInner=(id,curve='#fff')=>`<path d="${DROP}" fill="url(#${id}dr)"/><ellipse cx="206" cy="236" rx="22" ry="40" transform="rotate(28 206 236)" fill="#fff" opacity=".35"/><path d="${CURVE}" fill="none" stroke="${curve}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="356" cy="278" r="20" fill="${curve}"/>`;
const icon=(id='g')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs(id)}<rect width="512" height="512" rx="112" fill="url(#${id}bg)"/>${markInner(id)}</svg>`;
const iconSquare=(id='g')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs(id)}<rect width="512" height="512" fill="url(#${id}bg)"/>${markInner(id)}</svg>`;
// drop-only mark (transparent)
const mark=(id='m',curve='#1f3f2e')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="110 70 292 382">${defs(id)}${markInner(id,curve)}</svg>`;
// horizontal lockup
const lock=(ink,curve,id)=>{const s=0.78,mh=382*s,gap=40,tw=W.w,th=W.h;const H=Math.max(mh,th)+40;const ty=(H-th)/2+4;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(292*s+gap+tw+40)} ${Math.round(H)}">${defs(id)}<g transform="translate(20 ${(H-mh)/2}) scale(${s}) translate(-110 -70)">${markInner(id,curve)}</g><path transform="translate(${20+292*s+gap+W.ox} ${ty+W.oy})" d="${W.d}" fill="${ink}"/></svg>`};
fs.writeFileSync('glyon-icon.svg',icon());
fs.writeFileSync('glyon-icon-square.svg',iconSquare());
fs.writeFileSync('glyon-mark.svg',mark());
fs.writeFileSync('glyon-logo-light.svg',lock('#1f3f2e','#1f3f2e','l'));
fs.writeFileSync('glyon-logo-dark.svg',lock('#f6f1e6','#1f3f2e','d'));
fs.writeFileSync('word.json',JSON.stringify(W));
fs.writeFileSync('parts.json',JSON.stringify({DROP,CURVE}));
console.log('ok',W.w,W.h);
