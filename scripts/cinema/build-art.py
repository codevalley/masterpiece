"""Original vector artwork for the cinematic preview; rasterised offline for TV."""
from pathlib import Path
import math
OUT=Path('app/assets/cinema'); OUT.mkdir(parents=True,exist_ok=True)

def svg(body,view='0 0 1920 1080'):
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}"><defs><filter id="glow"><feGaussianBlur stdDeviation="16"/></filter><filter id="soft"><feGaussianBlur stdDeviation="65"/></filter><linearGradient id="metal" x2=".8" y2="1"><stop stop-color="#fafaf5"/><stop offset=".45" stop-color="#bfc9c4"/><stop offset="1" stop-color="#727c79"/></linearGradient><linearGradient id="black" x2=".8" y2="1"><stop stop-color="#353c3b"/><stop offset=".5" stop-color="#171d1a"/><stop offset="1" stop-color="#080d0b"/></linearGradient><radialGradient id="fade"><stop stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>{body}</svg>'

def controller():
 return '''<g transform="translate(935 225) rotate(-12 300 160)">
 <ellipse cx="290" cy="310" rx="280" ry="50" fill="#000" opacity=".35" filter="url(#soft)"/>
 <path d="M148 60 Q190 30 238 56 L358 56 Q410 30 452 64 Q484 90 504 159 L546 305 Q550 354 514 364 Q479 373 451 334 L394 265 L209 265 L145 341 Q119 371 87 353 Q61 337 70 301 L108 136 Q122 80 148 60Z" fill="url(#metal)" stroke="#e3eee2" stroke-width="2"/>
 <path d="M175 75 Q191 63 219 65 L381 65 Q407 62 429 82" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>
 <circle cx="178" cy="143" r="40" fill="#535c57"/><circle cx="178" cy="143" r="32" fill="#202824" stroke="#758477" stroke-width="3"/><circle cx="178" cy="143" r="23" fill="#303c33"/>
 <circle cx="363" cy="223" r="38" fill="#535c57"/><circle cx="363" cy="223" r="30" fill="#202824" stroke="#758477" stroke-width="3"/>
 <path d="M226 196h25v-25h24v25h25v24h-25v25h-24v-25h-25Z" fill="#253029" stroke="#818f83" stroke-width="2"/>
 <g fill="#28392d" stroke="#8b9b8a" stroke-width="2"><circle cx="426" cy="116" r="15"/><circle cx="455" cy="145" r="15"/><circle cx="397" cy="145" r="15"/><circle cx="426" cy="174" r="15"/></g>
 <g font-family="Arial" font-size="15" text-anchor="middle"><text x="426" y="122" fill="#dbe49f">Y</text><text x="455" y="151" fill="#edaaa1">B</text><text x="397" y="151" fill="#9dc9ef">X</text><text x="426" y="180" fill="#a0dba0">A</text></g>
 <circle cx="302" cy="115" r="19" fill="#f2f8ec"/><path d="M291 106q11 2 22 18m0-18q-11 2-22 18" stroke="#3d5841" stroke-width="3" fill="none"/>
 <circle cx="272" cy="155" r="8" fill="#6c7a70"/><circle cx="331" cy="155" r="8" fill="#6c7a70"/>
 </g>'''

palettes={
'xbox':('#06140f','#255c39','#a3d584'), 'airplay':('#101a31','#476f9e','#afdcf3'),
'netflix':('#200609','#8d111e','#fb473e'), 'primevideo':('#041b2c','#006897','#50cded'),
'appletv':('#141321','#443e58','#d0c7e9'), 'spotify':('#09251c','#23784c','#8edca0'),
'youtube':('#28110f','#a43223','#ff9a67'), 'sonyliv':('#1d0c32','#71367c','#ecae70'),
'hotstar':('#10133d','#493892','#e7a7e5')}
for name,(base,mid,light) in palettes.items():
 body=f'<rect width="1920" height="1080" fill="{base}"/><ellipse cx="1510" cy="280" rx="840" ry="710" fill="{mid}" opacity=".65" filter="url(#soft)"/>'
 if name=='xbox':
  for i in range(7):
   body+=f'<ellipse cx="1410" cy="380" rx="{275+i*66}" ry="{275+i*66}" fill="none" stroke="{light}" stroke-width="{2 if i else 5}" opacity="{.18-i*.02}" transform="rotate(-24 1410 380)"/>'
  body+=f'<ellipse cx="1400" cy="370" rx="310" ry="300" fill="{light}" opacity=".12" filter="url(#soft)"/>'+controller()
 elif name=='airplay':
  for i in range(9):
   body+=f'<path d="M{1050+i*65} -80 Q{620+i*80} 350 {1220+i*66} 560 T{1520+i*60} 1200" stroke="{light}" stroke-width="{26-i*2}" opacity="{.025+i*.012}" fill="none"/>'
  body+='''<g transform="translate(1160 165) rotate(-9 220 170)"><rect width="490" height="285" rx="16" fill="url(#black)" stroke="#9abbd5" stroke-width="3"/><rect x="13" y="13" width="464" height="258" rx="8" fill="#536f92"/><path d="M14 224Q200 31 476 129V271H14Z" fill="#88aac1"/><path d="M14 262Q220 116 476 197V271H14Z" fill="#b1c5d4"/><path d="M-45 286H535L491 310H3Z" fill="url(#metal)"/><rect x="195" y="286" width="100" height="8" rx="4" fill="#697b84"/></g>'''
 elif name=='netflix':
  body+=f'<path d="M1220 -100L1440 -100L1210 900L990 900Z" fill="#700c18"/><path d="M1540 -100L1760 -100L1530 900L1310 900Z" fill="#c91e2c"/><path d="M1220 -100L1440 -100L1530 900L1310 900Z" fill="#f63542" opacity=".65"/>'
 elif name=='primevideo':
  for i in range(12):
   body+=f'<path d="M850 {140+i*32} Q1350 {560+i*18} 2150 {-220+i*45}" fill="none" stroke="{light}" stroke-width="{5+i*2}" opacity="{.04+i*.009}"/>'
  body+=f'<path d="M1190 300Q1450 470 1720 245M1625 235L1735 230L1711 333" fill="none" stroke="{light}" stroke-width="20" stroke-linecap="round" opacity=".65"/>'
 elif name=='appletv':
  for row in range(16):
   for col in range(15):
    n=(row*7+col*3)%10; x=950+col*64; y=80+row*58
    body+=f'<text x="{x}" y="{y}" font-family="monospace" font-size="{26+(row+col)%3*5}" fill="{light}" opacity="{.06+((col*row)%7)*.022}">{n}</text>'
  body+=f'<ellipse cx="1450" cy="310" rx="430" ry="340" fill="url(#fade)"/>'
 elif name=='spotify':
  for r in range(90,660,17):
   body+=f'<circle cx="1500" cy="370" r="{r}" fill="none" stroke="{light}" stroke-width="1.3" opacity=".12"/>'
  body+=f'<circle cx="1500" cy="370" r="170" fill="#08271d"/><circle cx="1500" cy="370" r="8" fill="{light}"/>'
  for i in range(3): body+=f'<path d="M1380 {315+i*42}Q1500 {275+i*48} 1615 {330+i*35}" stroke="{light}" opacity=".7" stroke-width="{20-i*3}" fill="none" stroke-linecap="round"/>'
 elif name=='youtube':
  for i in range(5):
   body+=f'<rect x="{1100+i*30}" y="{100+i*24}" width="{640-i*60}" height="{440-i*48}" rx="{100-i*10}" fill="none" stroke="{light}" stroke-width="2" opacity="{.07+i*.035}" transform="rotate(-9 1400 300)"/>'
  body+=f'<path d="M1340 210L1535 320L1340 430Z" fill="{light}" opacity=".64"/>'
 elif name=='sonyliv':
  for i,color in enumerate(['#ffb46c','#d8456d','#913eaf','#4c63d9']):
   body+=f'<rect x="{1050+i*135}" y="{95+i*20}" width="240" height="500" rx="120" fill="{color}" opacity=".46" transform="rotate(26 1400 350)"/>'
 else:
  for i in range(10):
   body+=f'<ellipse cx="1450" cy="320" rx="{150+i*48}" ry="{45+i*25}" fill="none" stroke="{light}" opacity="{.3-i*.025}" stroke-width="{2+i*.3}" transform="rotate(-35 1450 320)"/>'
  for i in range(60):
   x=930+(i*173)%950; y=70+(i*137)%650
   body+=f'<circle cx="{x}" cy="{y}" r="{1+(i%3)*.7}" fill="{light}" opacity="{.15+(i%5)*.1}"/>'
 body+='<defs><linearGradient id="shade"><stop stop-color="#05090d" stop-opacity=".65"/><stop offset=".55" stop-color="#05090d" stop-opacity="0"/></linearGradient><linearGradient id="floor" x2="0" y2="1"><stop offset=".35" stop-color="#040709" stop-opacity="0"/><stop offset="1" stop-color="#040709" stop-opacity=".8"/></linearGradient></defs><rect width="1920" height="1080" fill="url(#shade)"/><rect width="1920" height="1080" fill="url(#floor)"/>'
 (OUT/(name+'.svg')).write_text(svg(body))
# Original neutral device glyphs; other service marks use existing licensed assets.
(OUT/'xbox-icon.svg').write_text(svg(controller().replace('<ellipse cx="290" cy="310" rx="280" ry="50" fill="#000" opacity=".35" filter="url(#soft)"/>', ''), '980 240 530 400'))
(OUT/'airplay-icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path d="M52 90H24a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8h112a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8h-28" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/><path d="m80 64 30 40H50Z" fill="white"/></svg>')
