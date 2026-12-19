/** First-party vector fixtures for review, diagnostics and the public sample. */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const dir = new URL('../public/images/plugin/',import.meta.url);
await mkdir(dir,{recursive:true});
function cup(x,y,scale,flip,latte) {
  return '<g transform="translate('+x+' '+y+') scale('+(flip?-scale:scale)+' '+scale+')">' + `
    <ellipse cx="22" cy="33" rx="211" ry="208" fill="#240e09" opacity=".28" filter="url(#shadow)"/>
    <circle r="207" fill="url(#rim)"/><circle r="191" fill="none" stroke="#998779" stroke-width="2"/>
    <circle r="180" fill="#a8927a" opacity=".55"/>
    <rect x="95" y="-25" width="97" height="55" rx="21" fill="url(#rim)" transform="rotate(32)"/>
    <circle r="150" fill="#fffdf3"/><circle r="136" fill="#897c66"/>
    <circle r="130" fill="url(#coffee)"/>
    <circle r="124" stroke="#fddc91" stroke-width="5" stroke-dasharray="2 8" fill="none" opacity=".65"/>
    `+(latte ? Array.from({length:5},(_,i)=>'<path d="M0 94 C-172 -37 -48 -110 0 -41 C48 -110 172 -37 0 94" transform="translate(0 '+(-i*11)+') scale('+(1-i*.17)+')" fill="'+(i%2===0?'#fff5da':'#ce854d')+'"/>').join('') :
     '<path d="M-95 42 Q-132 -60 -26 -106" stroke="#ffdaa3" stroke-width="12" opacity=".55" fill="none"/>')+'</g>';
}
for(const label of ['A','B','C']){
  const a=label==='A', b=label==='B';
  const content=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <filter id="shadow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="27"/></filter>
      <linearGradient id="rim" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e0cfb7"/></linearGradient>
      <radialGradient id="coffee"><stop stop-color="#39190d"/><stop offset=".83" stop-color="#753517"/><stop offset="1" stop-color="#e3a459"/></radialGradient>
    </defs>
    <rect width="1280" height="720" fill="`+(b?'#162736':'#eec576')+`"/>
    <path d="M700 0 H1280 V720 H558 Z" fill="`+(a?'#e65328':b?'#e85120':'#173e32')+`"/>
    `+cup(a?340:309,a?423:b?302:358,a?.98:b?1.18:.85,true,false)+cup(968,a?423:b?302:358,a?.98:b?1.18:1.55,false,true)+`
    <g font-family="Arial, sans-serif" font-weight="900" text-anchor="middle" fill="#fffcec">
    `+(a?'<text x="640" y="158" font-size="152" stroke="#241307" stroke-width="20" paint-order="stroke">€2 vs €20</text>':
     b?'<text x="307" y="676" font-size="136">€2</text><text x="1080" y="676" font-size="136">€20</text>':
       '<g transform="rotate(-8,617,360)"><rect x="472" y="258" width="304" height="190" rx="28" fill="#fb5820"/><text x="624" y="399" font-size="132">10×?</text></g>')+
    '</g></svg>';
  await sharp(Buffer.from(content)).png({palette:true,colours:256}).toFile(new URL('coffee-'+label+'.png',dir).pathname);
}
