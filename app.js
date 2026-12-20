'use strict';

// Dr. Hummingbird Proxy Atelier — no external JavaScript libraries required.
// Card data comes from Scryfall only when a user explicitly searches for a card.
const W = 900, H = 1257, FOOTER = 'Proxy by Dr. Hummingbird';
const $ = id => document.getElementById(id);
const canvas = $('cardCanvas');
const ctx = canvas.getContext('2d');
const palettes = {
  classic: {border:'#514635',outer:'#aa956b',line:'#dbc292',paper:'#e7dbc0',ink:'#28352f',top:'#3a5e54',bottom:'#9da87f',muted:'#5e6654',glow:'#cfad70',foot:'#243b39'},
  gothic: {border:'#201b26',outer:'#8a6a84',line:'#d6a1b8',paper:'#ded1d7',ink:'#30202e',top:'#372539',bottom:'#875069',muted:'#71445c',glow:'#dba1b7',foot:'#241d2c'},
  winter: {border:'#345567',outer:'#a1cbd7',line:'#f5e6c1',paper:'#eaf1ee',ink:'#2c4550',top:'#477c97',bottom:'#9abfca',muted:'#487789',glow:'#fff1c8',foot:'#315568'},
  minimal:{border:'#152d31',outer:'#b6c8b8',line:'#e3d7ad',paper:'#edf0e6',ink:'#20343b',top:'#25454c',bottom:'#6e9c91',muted:'#58716e',glow:'#c9d3b5',foot:'#19363c'},
  black:{border:'#161719',outer:'#676469',line:'#d6c3a3',paper:'#dedbd5',ink:'#24242a',top:'#26272e',bottom:'#46444e',muted:'#6c6064',glow:'#a99479',foot:'#121317'},
  white:{border:'#e3dac9',outer:'#f9f6ed',line:'#ad9b7d',paper:'#fffdf7',ink:'#30313a',top:'#f6efe1',bottom:'#dcd1b9',muted:'#8b806a',glow:'#e7dcbf',foot:'#63594c'}
};
let current = {
  name:'Your Wonderful Card',mana:'{2}{G}',type:'Artifact — Magical Curiosity',oracle:'Tap: Add one mana of any color.\n\nA tiny spark of something wonderful.',flavor:'',pt:'',theme:'classic',art:null,zoom:100,x:0,y:0,showManaLetters:true,borderColor:null,accentColor:null,paperColor:null,textOpacity:100,fontStyle:'classic',frameOverlay:null
};
let artImage = null;
let frameImage = null;
const savedTemplateKey='hummingbird_frame_templates_v12';
const fontFamilies={classic:'Georgia,serif',serif:'Palatino Linotype,Georgia,serif',modern:'Arial,sans-serif'};
function fontFor(s){return fontFamilies[s.fontStyle]||fontFamilies.classic;}
function paletteFor(s){const base=palettes[s.theme]||palettes.classic;return {...base,border:s.borderColor||base.border,line:s.accentColor||base.line,paper:s.paperColor||base.paper};}
let collection = [];
let db = null;
let toastTimer = null;

function notify(message){const n=$('toast');n.textContent=message;n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),3500);}
function roundRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
function fillRound(c,x,y,w,h,r,color){c.fillStyle=color;roundRect(c,x,y,w,h,r);c.fill();}
function strokeRound(c,x,y,w,h,r,color,width=2){c.strokeStyle=color;c.lineWidth=width;roundRect(c,x,y,w,h,r);c.stroke();}
function gradient(c,x,y,h,c1,c2){const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;}
function fitText(c,text,maxWidth,initial,min=18,font='Georgia,serif'){let size=initial;c.font=`bold ${size}px ${font}`;while(c.measureText(text).width>maxWidth&&size>min){size-=1;c.font=`bold ${size}px ${font}`;}return size;}
function wrapText(c,text,maxWidth){const lines=[];String(text).split('\n').forEach(par=>{if(!par.trim()){lines.push('');return;}let line='';for(const word of par.split(/\s+/)){const next=line?line+' '+word:word;if(c.measureText(next).width>maxWidth&&line){lines.push(line);line=word;}else{line=next;}}if(line)lines.push(line);});return lines;}
function textBlock(c,text,x,y,maxWidth,maxHeight,initialSize,italic=false,font='Georgia,serif'){let size=initialSize,lines=[];for(;size>=20;size-=2){c.font=`${italic?'italic ':''}${size}px ${font}`;lines=wrapText(c,text,maxWidth);if(lines.length*size*1.27<=maxHeight)break;}c.font=`${italic?'italic ':''}${Math.max(20,size)}px ${font}`;const lineHeight=Math.max(20,size)*1.27;let yy=y;for(const line of lines){if(yy>y+maxHeight-lineHeight*.25)break;c.fillText(line,x,yy);yy+=lineHeight;}return yy;}
function drawSparkles(c,p,w=900,h=1257){c.save();c.strokeStyle=p.line;c.globalAlpha=.62;for(const [x,y,r] of [[73,85,15],[824,83,12],[63,1168,8],[833,1152,10]]){c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);c.stroke();}c.restore();}
function drawFrame(c,s){const p=paletteFor(s);const ff=fontFor(s);c.clearRect(0,0,W,H);c.save();
  fillRound(c,0,0,W,H,36,p.border);fillRound(c,12,12,W-24,H-24,27,p.outer);fillRound(c,27,27,W-54,H-54,22,gradient(c,20,20,H,p.top,p.bottom));
  strokeRound(c,21,21,W-42,H-42,23,p.line,4);strokeRound(c,35,35,W-70,H-70,17,p.line,2);
  if(s.theme==='gothic'){c.strokeStyle=p.line;c.globalAlpha=.55;c.lineWidth=4;for(let i=0;i<6;i++){const y=220+i*145;c.beginPath();c.moveTo(40,y);c.quadraticCurveTo(78,y-44,40,y-85);c.moveTo(860,y);c.quadraticCurveTo(822,y-44,860,y-85);c.stroke();}c.globalAlpha=1;}
  if(s.theme==='winter'){c.globalAlpha=.48;c.fillStyle='#fff';for(let i=0;i<38;i++){const x=48+((i*151)%804),y=58+((i*197)%1124);c.beginPath();c.arc(x,y,i%3===0?4:2,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
  if(s.theme==='classic'){c.strokeStyle=p.line;c.lineWidth=3;c.globalAlpha=.65;for(const y of [82,1120]){c.beginPath();c.moveTo(70,y);c.bezierCurveTo(145,y-26,205,y+26,280,y);c.moveTo(620,y);c.bezierCurveTo(695,y-26,755,y+26,830,y);c.stroke();}c.globalAlpha=1;}
  if(s.theme==='black'||s.theme==='white'){c.strokeStyle=p.line;c.lineWidth=3;c.globalAlpha=.65;for(const x of [48,852]){c.beginPath();c.moveTo(x,165);c.lineTo(x,1127);c.stroke();}c.globalAlpha=1;}
  if(s.theme==='minimal'){c.strokeStyle=p.line;c.lineWidth=2;for(let x=55;x<860;x+=40){c.beginPath();c.moveTo(x,33);c.lineTo(x+14,33);c.stroke();}}
  drawSparkles(c,p);
  // Card title and mana row.
  c.globalAlpha=(s.textOpacity??100)/100;fillRound(c,54,58,792,89,15,p.paper);c.globalAlpha=1;strokeRound(c,54,58,792,89,15,p.line,4);
  const mana = parseMana(s.mana);let manaWidth=mana.length*52;
  const nameWidth=Math.max(280,735-manaWidth);
  c.fillStyle=p.ink;c.font=`bold ${fitText(c,s.name,nameWidth,48,23,ff)}px ${ff}`;c.textBaseline='middle';c.fillText(s.name||'Untitled',80,101);
  drawMana(c,mana,814,102,p,s.showManaLetters!==false);
  // Main artwork, always custom or abstract placeholder.
  c.save();roundRect(c,58,169,784,560,11);c.clip();drawArt(c,s,58,169,784,560,p);c.restore();strokeRound(c,58,169,784,560,11,p.line,6);
  // Typeline.
  c.globalAlpha=(s.textOpacity??100)/100;fillRound(c,54,746,792,73,12,p.paper);c.globalAlpha=1;strokeRound(c,54,746,792,73,12,p.line,4);
  c.fillStyle=p.ink;c.font=`bold ${fitText(c,s.type,733,37,21,ff)}px ${ff}`;c.fillText(s.type||'Card',79,783);
  // Text box.
  c.globalAlpha=(s.textOpacity??100)/100;fillRound(c,54,836,792,306,12,p.paper);c.globalAlpha=1;strokeRound(c,54,836,792,306,12,p.line,4);
  c.fillStyle=p.ink;c.textBaseline='alphabetic';
  const hasFlavor=Boolean(s.flavor&&s.flavor.trim());
  const textRoom=hasFlavor?177:255;
  const textEnd=textBlock(c,s.oracle||'',85,884,724,textRoom,34,false,ff);
  if(hasFlavor){c.strokeStyle=p.muted;c.globalAlpha=.4;c.lineWidth=2;c.beginPath();c.moveTo(90,1073);c.lineTo(810,1073);c.stroke();c.globalAlpha=1;c.fillStyle=p.muted;textBlock(c,s.flavor,90,1103,715,40,24,true,ff);}
  if(s.pt&&s.pt.trim()){fillRound(c,690,1090,140,56,12,p.paper);strokeRound(c,690,1090,140,56,12,p.line,3);c.textAlign='center';c.textBaseline='middle';c.fillStyle=p.ink;c.font=`bold 31px ${ff}`;c.fillText(s.pt,760,1118);c.textAlign='left';}
  // Optional uploaded PNG/WebP overlay. Keep its text/art windows transparent.
  if(s.frameOverlay&&frameImage){c.drawImage(frameImage,0,0,W,H);}
  // Fixed, readable proxy notice as an integrated footer on every frame.
  fillRound(c,166,1170,568,51,17,p.foot);strokeRound(c,166,1170,568,51,17,p.line,2);
  c.fillStyle='#fff4dd';c.textAlign='center';c.textBaseline='middle';c.font='bold 27px Georgia,serif';c.fillText(FOOTER,450,1196);c.textAlign='left';
  c.restore();
}
function drawArt(c,s,x,y,w,h,p){if(s.art&&artImage){const im=artImage;const scale=Math.max(w/im.width,h/im.height)*(Number(s.zoom)||100)/100;const iw=im.width*scale,ih=im.height*scale;const maxDx=Math.max(0,(iw-w)/2),maxDy=Math.max(0,(ih-h)/2);const dx=x+(w-iw)/2+(Number(s.x)||0)/100*maxDx;const dy=y+(h-ih)/2+(Number(s.y)||0)/100*maxDy;c.drawImage(im,dx,dy,iw,ih);return;}
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,p.top);g.addColorStop(.4,'#607f77');g.addColorStop(1,'#192b38');c.fillStyle=g;c.fillRect(x,y,w,h);
  c.globalAlpha=.28;for(let i=0;i<12;i++){const px=x+(i*193)%w,py=y+((i*157)%h);const rad=25+(i*37)%130;const rg=c.createRadialGradient(px,py,0,px,py,rad);rg.addColorStop(0,p.glow);rg.addColorStop(1,'transparent');c.fillStyle=rg;c.fillRect(px-rad,py-rad,rad*2,rad*2);}c.globalAlpha=1;
  c.strokeStyle=p.glow;c.lineWidth=8;c.globalAlpha=.8;for(let i=0;i<4;i++){c.beginPath();c.ellipse(x+w/2,y+h/2,w*(.21+i*.08),h*(.16+i*.06),-.35,0,2*Math.PI);c.stroke();}c.globalAlpha=1;
  c.fillStyle='#f6e5b5';c.textAlign='center';c.font='bold 70px Georgia,serif';c.fillText('✧',x+w/2,y+h/2+23);c.font='italic 25px Georgia,serif';c.fillText('Your artwork here',x+w/2,y+h-42);c.textAlign='left';
}
function parseMana(mana){return Array.from(String(mana||'').matchAll(/\{([^}]+)\}/g)).map(m=>m[1]).slice(0,12);}
function drawMana(c,symbols,right,y,p,showLetters=true){const size=42,gap=7;let xx=right-(size+gap)*symbols.length+gap;for(const sym of symbols){const col=({'W':'#fbefd5','U':'#b4d8e9','B':'#aca2b8','R':'#ecc0a7','G':'#c1d6b5'}[sym.toUpperCase()]||'#d4d1c8');c.beginPath();c.fillStyle=col;c.arc(xx+21,y,21,0,Math.PI*2);c.fill();c.strokeStyle='#4b4d44';c.lineWidth=2;c.stroke();c.fillStyle='#26312b';c.font=`bold ${sym.length>2?14:20}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';if(showLetters||!['W','U','B','R','G'].includes(sym.toUpperCase()))c.fillText(sym,xx+21,y+1);xx+=size+gap;}c.textAlign='left';}
function syncFromInputs(){
  for(const [id,key] of [['cardName','name'],['manaCost','mana'],['typeLine','type'],['oracleText','oracle'],['flavorText','flavor'],['powerToughness','pt']])current[key]=$(id).value;
  current.zoom=+$('artZoom').value;current.x=+$('artX').value;current.y=+$('artY').value;
  current.showManaLetters=$('showManaLetters').checked;current.fontStyle=$('fontStyle').value;current.textOpacity=+$('textOpacity').value;
  current.borderColor=$('borderColor').value;current.accentColor=$('accentColor').value;current.paperColor=$('paperColor').value;
  drawFrame(ctx,current);
  $('zoomOutput').textContent=`${current.zoom} %`;$('xOutput').textContent=current.x;$('yOutput').textContent=current.y;
  $('opacityOutput').textContent=`${current.textOpacity} %`;
}
function fillInputs(s){
  for(const [id,key] of [['cardName','name'],['manaCost','mana'],['typeLine','type'],['oracleText','oracle'],['flavorText','flavor'],['powerToughness','pt']])$(id).value=s[key]||'';
  $('artZoom').value=s.zoom??100;$('artX').value=s.x??0;$('artY').value=s.y??0;
  $('showManaLetters').checked=s.showManaLetters!==false;$('fontStyle').value=s.fontStyle||'classic';$('textOpacity').value=s.textOpacity??100;
  const p=paletteFor(s);$('borderColor').value=p.border;$('accentColor').value=p.line;$('paperColor').value=p.paper;
  document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('selected',b.dataset.theme===s.theme));syncFromInputs();
}
function resetFrameColors(){const p=palettes[current.theme]||palettes.classic;current.borderColor=p.border;current.accentColor=p.line;current.paperColor=p.paper;fillInputs(current);}
function loadImage(data){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Bild konnte nicht gelesen werden.'));im.src=data;});}
async function setArtwork(data){artImage=data?await loadImage(data):null;current.art=data;syncFromInputs();}
async function setFrameOverlay(data){frameImage=data?await loadImage(data):null;current.frameOverlay=data;syncFromInputs();}
async function importArtwork(file){if(!file)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)){notify('Bitte PNG, JPG oder WebP auswählen.');return;}if(file.size>35*1024*1024){notify('Das Bild ist zu gross (maximal 35 MB).');return;}const url=URL.createObjectURL(file);try{const im=await loadImage(url);const max=1800,ratio=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));c.getContext('2d').drawImage(im,0,0,c.width,c.height);await setArtwork(c.toDataURL('image/jpeg',.94));$('artZoom').value=100;$('artX').value=0;$('artY').value=0;syncFromInputs();notify('Dein Artwork ist geladen! ✧');}catch(e){notify(e.message);}finally{URL.revokeObjectURL(url);}}
async function importFrameFile(file){
  if(!file)return;
  if(!['image/png','image/webp'].includes(file.type)){notify('Bitte ein PNG- oder WebP-Rahmenbild auswählen.');return;}
  if(file.size>12*1024*1024){notify('Das Rahmenbild darf maximal 12 MB gross sein.');return;}
  try{const raw=await fileToDataUrl(file);const im=await loadImage(raw);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(im,0,0,W,H);
    await setFrameOverlay(c.toDataURL('image/png'));notify('Eigener Rahmen geladen!');}catch(e){notify('Rahmen konnte nicht geladen werden: '+e.message);}
}
function fileToDataUrl(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('Lesefehler'));r.readAsDataURL(file);});}
function readTemplates(){try{const v=JSON.parse(localStorage.getItem(savedTemplateKey)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
function updateTemplateOptions(){const el=$('savedTemplates');const selected=el.value;el.replaceChildren(new Option('Vorlage wählen …',''));for(const name of Object.keys(readTemplates()).sort())el.add(new Option(name,name));if(readTemplates()[selected])el.value=selected;}
function saveTemplate(){const name=$('templateName').value.trim();if(!name){notify('Bitte eine Bezeichnung für die Vorlage eingeben.');return;}
  if(name.length>70){notify('Vorlagenname ist zu lang.');return;}syncFromInputs();const all=readTemplates();
  all[name]={theme:current.theme,showManaLetters:current.showManaLetters,borderColor:current.borderColor,accentColor:current.accentColor,paperColor:current.paperColor,fontStyle:current.fontStyle,textOpacity:current.textOpacity,frameOverlay:current.frameOverlay};
  try{localStorage.setItem(savedTemplateKey,JSON.stringify(all));updateTemplateOptions();$('savedTemplates').value=name;notify('Rahmenvorlage gespeichert!');}
  catch{notify('Vorlage zu gross für Browserspeicher. Bitte kleineres Rahmenbild verwenden.');}}
async function loadTemplate(){const name=$('savedTemplates').value;const template=readTemplates()[name];if(!template){notify('Bitte eine gespeicherte Vorlage wählen.');return;}
  Object.assign(current,template);try{await setFrameOverlay(current.frameOverlay||null);fillInputs(current);notify('Vorlage geladen!');}catch(e){notify('Vorlage konnte nicht geladen werden: '+e.message);}}
function deleteTemplate(){const name=$('savedTemplates').value;if(!name)return;if(!confirm(`Vorlage «${name}» löschen?`))return;const all=readTemplates();delete all[name];localStorage.setItem(savedTemplateKey,JSON.stringify(all));updateTemplateOptions();notify('Vorlage gelöscht.');}
function parseDeckList(raw){const entries=[];const bad=[];for(const rawLine of raw.split(/\r?\n/)){
 let line=rawLine.trim();if(!line||/^(#|\/\/|sideboard:|commander:|deck:)/i.test(line))continue;
 line=line.replace(/\s+\([A-Z0-9]{2,8}\)\s+\d+\s*$/,'').replace(/\s+\*F\*$/i,'').trim();
 const m=line.match(/^(\d+)\s*[xX]?\s+(.+)$/);const count=m?Number(m[1]):1;const name=(m?m[2]:line).trim();
 if(!name||!Number.isInteger(count)||count<1||count>100){bad.push(rawLine);continue;}
 if(entries.length+count>100)throw new Error('Maximal 100 Karten pro Import.');
 for(let i=0;i<count;i++)entries.push(name);
 }return {entries,bad};}
function scryfallDataToState(data,base){const face=(data.card_faces&&data.card_faces[0])||data;return {...base,name:face.name||data.name,mana:face.mana_cost||data.mana_cost||'',type:face.type_line||data.type_line||'',oracle:face.oracle_text||data.oracle_text||'',flavor:face.flavor_text||data.flavor_text||'',pt:face.power!==undefined?`${face.power}/${face.toughness}`:face.loyalty?`Loyalty ${face.loyalty}`:'',art:null,zoom:100,x:0,y:0};}
async function importDeckList(){
  const btn=$('importDeck'),status=$('deckStatus');let parsed;
  try{parsed=parseDeckList($('deckList').value);}catch(e){notify(e.message);return;}
  if(!parsed.entries.length){notify('Keine gültigen Kartennamen gefunden.');return;}
  if(parsed.bad.length){notify(`${parsed.bad.length} Zeilen nicht erkannt. Bitte Deckliste prüfen.`);return;}
  btn.disabled=true;const failed=[];let done=0;const cache=new Map();syncFromInputs();const base={...current,art:null};
  try{
    for(const [i,name] of parsed.entries.entries()){
      status.textContent=`Importiere ${i+1} / ${parsed.entries.length}: ${name}`;
      try{
        if(!cache.has(name.toLowerCase())){const data=await scryfallGet(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(name)}`);cache.set(name.toLowerCase(),scryfallDataToState(data,base));await new Promise(r=>setTimeout(r,130));}
        const card={...cache.get(name.toLowerCase())};const preview=(await cardCanvasFor(card)).toDataURL('image/jpeg',.82);
        collection.push({id:Date.now()+'-'+i+'-'+Math.random().toString(36).slice(2,8),data:card,preview});done++;
      }catch(e){failed.push(name);}
    }
    await persist();renderCollection();status.textContent=`${done} Karten importiert.${failed.length?` Nicht gefunden: ${failed.join(', ')}`:''}`;
    notify(`${done} Karten zur Sammlung hinzugefügt!`);
  }finally{btn.disabled=false;}
}
function applyScryfallCard(data){
  const face=(data.card_faces&&data.card_faces[0])||data;
  const name=face.name||data.name;
  current.name=name;
  current.mana=face.mana_cost||data.mana_cost||'';
  current.type=face.type_line||data.type_line||'';
  current.oracle=face.oracle_text||data.oracle_text||'';
  current.flavor=face.flavor_text||data.flavor_text||'';
  current.pt=face.power!==undefined?`${face.power}/${face.toughness}`:face.loyalty?`Loyalty ${face.loyalty}`:'';
  fillInputs(current);
  $('searchStatus').textContent=`✓ ${data.name} gefunden${data.card_faces?' · erste Kartenseite':''}. Texte sind editierbar.`;
  $('searchSuggestions').replaceChildren();
  notify(`${name} geladen!`);
}
async function scryfallGet(url){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const res=await fetch(url,{headers:{Accept:'application/json'},signal:controller.signal});
    const data=await res.json();
    if(!res.ok)throw new Error(data.details||'Karte nicht gefunden.');
    return data;
  }finally{clearTimeout(timer);}
}
async function loadScryfallName(name){
  $('searchStatus').textContent=`Lade ${name} …`;
  try{
    const data=await scryfallGet(`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}`);
    applyScryfallCard(data);
  }catch(error){$('searchStatus').textContent='Karte konnte nicht geladen werden: '+error.message;}
}
function showSearchSuggestions(names){
  const container=$('searchSuggestions');container.replaceChildren();
  for(const name of names.slice(0,20)){
    const btn=document.createElement('button');btn.type='button';btn.className='suggestion-button';
    btn.textContent=name;
    btn.addEventListener('click',()=>{ $('cardSearch').value=name;loadScryfallName(name); });
    container.append(btn);
  }
}
async function searchCard(){
  const q=$('cardSearch').value.trim();
  if(!q){notify('Bitte zuerst einen Kartennamen eingeben.');return;}
  $('searchButton').disabled=true;
  $('searchStatus').textContent='Suche auf Scryfall …';
  $('searchSuggestions').replaceChildren();
  try{
    // Prefer autocomplete: unlike named/fuzzy it supports short, ambiguous names.
    const catalog=await scryfallGet(`https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(q)}`);
    const names=catalog.data||[];
    if(names.length===1){await loadScryfallName(names[0]);return;}
    if(names.length>1){
      const exact=names.find(name=>name.toLowerCase()===q.toLowerCase());
      if(exact){await loadScryfallName(exact);return;}
      showSearchSuggestions(names);
      $('searchStatus').textContent=`${names.length} passende Kartennamen – bitte eine Karte auswählen:`;
      return;
    }
    // No autocomplete result: fuzzy match also handles small spelling errors.
    const data=await scryfallGet(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(q)}`);
    applyScryfallCard(data);
  }catch(error){
    // If autocomplete fails (e.g. typo), try fuzzy matching as a second chance.
    try{
      const data=await scryfallGet(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(q)}`);
      applyScryfallCard(data);
    }catch(fallbackError){
      $('searchStatus').textContent=error.name==='AbortError'?'Zeitüberschreitung bei Scryfall.':'Keine passende Karte gefunden: '+fallbackError.message;
    }
  }finally{$('searchButton').disabled=false;}
}

function renderSnapshot(s){const c=document.createElement('canvas');c.width=W;c.height=H;const context=c.getContext('2d');drawFrame(context,s);return c;}
async function cardCanvasFor(s){const priorImage=artImage,priorFrame=frameImage;try{artImage=s.art?await loadImage(s.art):null;frameImage=s.frameOverlay?await loadImage(s.frameOverlay):null;return renderSnapshot(s);}finally{artImage=priorImage;frameImage=priorFrame;}}
async function makeEntry(){syncFromInputs();const snap={...current};const image=canvas.toDataURL('image/jpeg',.88);return {id:Date.now()+'-'+Math.random().toString(36).slice(2,8),data:snap,preview:image};}
async function addCard(){const entry=await makeEntry();collection.push(entry);await persist();renderCollection();notify(`${current.name} zur Sammlung hinzugefügt!`);}
async function renderCollection(){const list=$('collectionList');list.replaceChildren();if(!collection.length){list.innerHTML='<div class="empty-collection"><div class="empty-symbol">✧</div><strong>Hier ist noch Platz für Magie.</strong><span>Füge links deine erste Karte hinzu.</span></div>';}else{for(let i=0;i<collection.length;i++){const it=collection[i];const row=document.createElement('div');row.className='collection-item';const pic=document.createElement('img');pic.src=it.preview;pic.alt='Vorschau';const info=document.createElement('div');info.className='item-info';const title=document.createElement('strong');title.textContent=it.data.name||'Untitled';const subtitle=document.createElement('small');subtitle.textContent=({classic:'Classic',gothic:'Gothic',winter:'Winter',minimal:'Modern',black:'Classic Black',white:'Classic White'}[it.data.theme]||'Custom')+' · '+(i+1);const actions=document.createElement('div');actions.className='item-actions';const edit=document.createElement('button');edit.textContent='Bearbeiten';edit.title='Karte wieder im Editor laden';edit.onclick=()=>editCard(i);const dup=document.createElement('button');dup.textContent='＋';dup.title='Duplizieren';dup.onclick=async()=>{collection.splice(i+1,0,{...it,id:Date.now()+'-'+Math.random().toString(36).slice(2,8)});await persist();renderCollection();};const remove=document.createElement('button');remove.textContent='✕';remove.title='Entfernen';remove.onclick=async()=>{collection.splice(i,1);await persist();renderCollection();};actions.append(edit,dup,remove);info.append(title,subtitle,actions);row.append(pic,info);list.append(row);}}
  $('cardCount').textContent=String(collection.length);$('totalCards').textContent=String(collection.length);$('pageCount').textContent=String(Math.ceil(collection.length/9));$('downloadPdf').disabled=!collection.length;$('clearCollection').disabled=!collection.length;}
async function editCard(i){try{current={...collection[i].data};await setArtwork(current.art);await setFrameOverlay(current.frameOverlay||null);fillInputs(current);window.scrollTo({top:0,behavior:'smooth'});notify('Karte im Editor geladen. Hinzufügen erstellt eine neue Kopie.');}catch(e){notify('Karte konnte nicht geladen werden: '+e.message);}}
function downloadBlob(data,name){const link=document.createElement('a');const url=URL.createObjectURL(data);link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function downloadPng(){syncFromInputs();canvas.toBlob(b=>{if(b)downloadBlob(b,makeFilename(current.name)+'.png');},'image/png');}
function makeFilename(name){return String(name||'proxy').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55)||'proxy';}
function openDatabase(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(new Error('Keine lokale Datenbank verfügbar.'));const request=indexedDB.open('hummingbird_proxy_atelier',1);request.onupgradeneeded=()=>request.result.createObjectStore('projects');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function persist(){if(!db)return;return new Promise((resolve,reject)=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').put(collection,'collection');t.oncomplete=resolve;t.onerror=()=>reject(t.error);}).catch(()=>notify('Speichern im Browser fehlgeschlagen. Bitte Projekt als Datei sichern.'));}
function restore(){if(!db)return;const t=db.transaction('projects','readonly');const request=t.objectStore('projects').get('collection');request.onsuccess=()=>{if(Array.isArray(request.result)){collection=request.result;renderCollection();}};}
function exportProject(){const project={format:'hummingbird-proxy-project',version:2,created:new Date().toISOString(),cards:collection,templates:readTemplates()};downloadBlob(new Blob([JSON.stringify(project)],{type:'application/json'}),'dr-hummingbird-projekt.json');notify('Projektdatei heruntergeladen.');}
async function importProject(file){if(!file)return;try{const project=JSON.parse(await file.text());if(project.format!=='hummingbird-proxy-project'||!Array.isArray(project.cards))throw new Error('Keine gültige Projektdatei.');if(project.cards.length>200)throw new Error('Maximal 200 Karten pro Projektdatei.');for(const c of project.cards){if(!c.data||typeof c.data.name!=='string'||!c.preview||typeof c.preview!=='string'||!c.preview.startsWith('data:image/'))throw new Error('Projektdatei enthält ungültige Karten.');}if(collection.length&&!confirm('Aktuelle Sammlung durch das geladene Projekt ersetzen?'))return;collection=project.cards;if(project.templates&&typeof project.templates==='object'&&!Array.isArray(project.templates)){try{const merged={...readTemplates(),...project.templates};localStorage.setItem(savedTemplateKey,JSON.stringify(merged));updateTemplateOptions();}catch(e){notify('Rahmenvorlagen konnten nicht vollständig gespeichert werden.');}}await persist();renderCollection();notify(`${collection.length} Karten geladen!`);}catch(e){notify('Import fehlgeschlagen: '+e.message);}finally{$('importProject').value='';}}

// Generate an actual PDF using browser-native JPEG encoding; PDF library/server not needed.
// Every card is placed at exactly 63 × 88 mm on A4; 2 mm gaps and crop marks.
function makePdf(jpegs){const enc=new TextEncoder(),chunks=[],objects=[];let length=0;
  function push(part){const bytes=typeof part==='string'?enc.encode(part):part;chunks.push(bytes);length+=bytes.length;}
  function obj(id,content){objects[id]=length;push(`${id} 0 obj\n`);if(Array.isArray(content)){for(const part of content)push(part);}else push(content);push('\nendobj\n');}
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const pageW=595.2756,pageH=841.8898,cardW=63*72/25.4,cardH=88*72/25.4,gap=2*72/25.4;
  const gridW=3*cardW+2*gap,gridH=3*cardH+2*gap,startX=(pageW-gridW)/2,topY=(pageH-gridH)/2;
  const pageCount=Math.ceil(jpegs.length/9);
  // Object indices: 1 catalog, 2 pages, then each page object, stream and images.
  let nextId=3;const pages=[];const planned=[];
  for(let p=0;p<pageCount;p++){const entries=[];const count=Math.min(9,jpegs.length-p*9);const pageId=nextId++,contentId=nextId++;
    for(let k=0;k<count;k++)entries.push({id:nextId++,name:`Im${k+1}`,src:jpegs[p*9+k],index:k});
    pages.push(pageId);planned.push({pageId,contentId,entries});}
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Kids [${pages.map(id=>`${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  for(const page of planned){const xobjects=page.entries.map(e=>`/${e.name} ${e.id} 0 R`).join(' ');
    obj(page.pageId,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(3)} ${pageH.toFixed(3)}] /Resources << /XObject << ${xobjects} >> >> /Contents ${page.contentId} 0 R >>`);
    let content='q\n';for(const entry of page.entries){const col=entry.index%3,row=Math.floor(entry.index/3);const x=startX+col*(cardW+gap);const y=pageH-topY-cardH-row*(cardH+gap);
      content+=`q ${cardW.toFixed(4)} 0 0 ${cardH.toFixed(4)} ${x.toFixed(4)} ${y.toFixed(4)} cm /${entry.name} Do Q\n`;
      content+='0.5 G 0.35 w\n';const l=5,d=3;
      const fmt=n=>n.toFixed(3);for(const [cx,cy,dirX,dirY] of [[x,y,-1,-1],[x+cardW,y,1,-1],[x,y+cardH,-1,1],[x+cardW,y+cardH,1,1]]){
        content+=`${fmt(cx+dirX*d)} ${fmt(cy)} m ${fmt(cx+dirX*(d+l))} ${fmt(cy)} l S\n`;
        content+=`${fmt(cx)} ${fmt(cy+dirY*d)} m ${fmt(cx)} ${fmt(cy+dirY*(d+l))} l S\n`;
      }
    }content+='Q\n';const bytes=enc.encode(content);obj(page.contentId,[`<< /Length ${bytes.length} >>\nstream\n`,bytes,'\nendstream']);
    for(const entry of page.entries){obj(entry.id,[`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${entry.src.length} >>\nstream\n`,entry.src,'\nendstream']);}
  }
  const xref=length;push(`xref\n0 ${nextId}\n0000000000 65535 f \n`);for(let i=1;i<nextId;i++)push(`${String(objects[i]).padStart(10,'0')} 00000 n \n`);push(`trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks,{type:'application/pdf'});
}
async function pdfExport(){if(!collection.length)return;const btn=$('downloadPdf');btn.disabled=true;btn.textContent='PDF wird erstellt …';try{const jpegs=[];for(const item of collection){const card=await cardCanvasFor(item.data);const url=card.toDataURL('image/jpeg',.96);const binary=atob(url.split(',')[1]);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);jpegs.push(bytes);}
    const pdf=makePdf(jpegs);downloadBlob(pdf,'dr-hummingbird-proxies-a4.pdf');notify(`${collection.length} Karten als druckfertiges PDF exportiert!`);
  }catch(e){console.error(e);notify('PDF-Export fehlgeschlagen: '+e.message);}finally{btn.disabled=false;btn.textContent='↓ A4-PDF herunterladen';}}

async function init(){['cardName','manaCost','typeLine','oracleText','flavorText','powerToughness','artZoom','artX','artY'].forEach(id=>$(id).addEventListener('input',syncFromInputs));
  $('searchButton').addEventListener('click',searchCard);$('cardSearch').addEventListener('keydown',e=>{if(e.key==='Enter')searchCard();});
  $('artUpload').addEventListener('change',e=>importArtwork(e.target.files[0]));
  $('resetArt').onclick=()=>{for(const id of ['artZoom','artX','artY'])$(id).value=id==='artZoom'?100:0;syncFromInputs();};
  const zone=$('uploadZone');zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('dragover');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragover'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('dragover');importArtwork(e.dataTransfer.files[0]);});
  document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{current.theme=b.dataset.theme;resetFrameColors();});
  ['showManaLetters','borderColor','accentColor','paperColor','fontStyle','textOpacity'].forEach(id=>$(id).addEventListener('input',syncFromInputs));
  $('frameUpload').addEventListener('change',e=>{importFrameFile(e.target.files[0]);e.target.value='';});
  $('removeFrame').onclick=()=>setFrameOverlay(null);$('resetFrame').onclick=resetFrameColors;
  $('saveTemplate').onclick=saveTemplate;$('loadTemplate').onclick=loadTemplate;$('deleteTemplate').onclick=deleteTemplate;
  $('importDeck').onclick=importDeckList;updateTemplateOptions();
  let drag=null;canvas.addEventListener('pointerdown',e=>{if(!current.art)return;drag={x:e.clientX,y:e.clientY,xStart:current.x,yStart:current.y};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const rect=canvas.getBoundingClientRect();const zoom=(current.zoom||100)/100;
    const iw=artImage.width*Math.max(784/artImage.width,560/artImage.height)*zoom,ih=artImage.height*Math.max(784/artImage.width,560/artImage.height)*zoom;
    const maxDx=Math.max(1,(iw-784)/2),maxDy=Math.max(1,(ih-560)/2);
    $('artX').value=Math.max(-100,Math.min(100,Math.round(drag.xStart+((e.clientX-drag.x)/rect.width)*W/maxDx*100)));
    $('artY').value=Math.max(-100,Math.min(100,Math.round(drag.yStart+((e.clientY-drag.y)/rect.height)*H/maxDy*100)));
    syncFromInputs();});
  canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
  $('addCard').onclick=addCard;$('downloadPng').onclick=downloadPng;$('downloadPdf').onclick=pdfExport;
  $('clearCollection').onclick=async()=>{if(confirm('Wirklich alle Karten aus der Sammlung entfernen?')){collection=[];await persist();renderCollection();}};
  $('exportProject').onclick=exportProject;$('importProject').onchange=e=>importProject(e.target.files[0]);
  syncFromInputs();renderCollection();try{db=await openDatabase();restore();}catch(e){console.warn('IndexedDB unavailable',e);notify('Automatisches Speichern nicht verfügbar. Bitte Projektdatei verwenden.');}
}
init();
