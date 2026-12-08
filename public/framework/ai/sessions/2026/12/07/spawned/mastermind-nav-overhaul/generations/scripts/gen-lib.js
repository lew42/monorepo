// Helper for the Generations page scripts (Lew42 v3, page 335:2). Pasted at the top of each use_figma call.
// Based on minion-nav-figma/scripts/nav-lib.js: variables, text styles, fonts, AL frames, text, modes, instances.
const V={},COLS={};for(const c of await figma.variables.getLocalVariableCollectionsAsync()){COLS[c.name]=c;for(const id of c.variableIds){const v=await figma.variables.getVariableByIdAsync(id);V[v.name]=v;}}
const TS={};for(const s of await figma.getLocalTextStylesAsync())TS[s.name]=s;
await Promise.all([['Montserrat','Black'],['Montserrat','Bold'],['Montserrat','SemiBold'],['Montserrat','Medium'],['Material Icons','Regular'],['Inter','Regular'],['JetBrains Mono','Regular']].map(([family,style])=>figma.loadFontAsync({family,style})));
const paint=vn=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',V[vn]);
const fillV=(n,vn)=>{n.fills=vn?[paint(vn)]:[];return n;};
const strokeV=(n,vn,w)=>{n.strokes=[paint(vn)];n.strokeAlign='INSIDE';n.strokeWeight=w||1;return n;};
const bind=(n,p,vn)=>{if(vn==null)return;if(typeof vn==='number')n[p]=vn;else n.setBoundVariable(p,V[vn]);};
const pad=(n,p)=>{if(p==null)return;const a=Array.isArray(p)?(p.length===2?[p[0],p[1],p[0],p[1]]:p):[p,p,p,p];['paddingTop','paddingRight','paddingBottom','paddingLeft'].forEach((k,i)=>bind(n,k,a[i]));};
const AL=(dir,o={})=>{const f=figma.createAutoLayout(dir==='h'?'HORIZONTAL':'VERTICAL');f.name=o.name||'Frame';f.fills=[];if(o.fill)fillV(f,o.fill);pad(f,o.pad);bind(f,'itemSpacing',o.gap);if(o.align)f.counterAxisAlignItems=o.align;if(o.just)f.primaryAxisAlignItems=o.just;if(o.w||o.h){f.resize(o.w||f.width,o.h||f.height);f.layoutSizingHorizontal=o.w?'FIXED':'HUG';f.layoutSizingVertical=o.h?'FIXED':'HUG';}f.clipsContent=!!o.clip;if(o.wrap){f.layoutWrap='WRAP';bind(f,'counterAxisSpacing',o.gap);}return f;};
const add=(p,c,sx,sy)=>{p.appendChild(c);if(sx)c.layoutSizingHorizontal=sx;if(sy)c.layoutSizingVertical=sy;return c;};
const tx=async(p,style,chars,o={})=>{const t=figma.createText();await t.setTextStyleIdAsync(TS[style].id);t.characters=chars;fillV(t,o.color||'text');t.name=o.name||chars.slice(0,30);p.appendChild(t);if(o.w){t.resize(o.w,t.height);t.textAutoResize='HEIGHT';}else if(o.fill!==false){t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';}if(o.max)t.maxWidth=o.max;if(o.trunc){t.textTruncation='ENDING';t.maxLines=1;}return t;};
const MODES={light:'1:1',dark:'1:2',d:'1:4',m:'1:3',x:'1:5'};
const mode=(n,...ms)=>{for(const m of ms)n.setExplicitVariableModeForCollection((m==='light'||m==='dark')?COLS['Lew42 v3 - Color Mode']:COLS['Lew42 v3 - Scale'],MODES[m]);return n;};
const N=id=>figma.getNodeByIdAsync(id);
const setP=(i,props)=>{const cp=i.componentProperties;const keys=Object.keys(cp);const o={};for(const [n,v] of Object.entries(props)){const k=keys.find(k=>k.split('#')[0]===n);if(!k)throw new Error('no prop '+n+' on '+i.name);o[k]=v;}i.setProperties(o);return i;};
const IC={star:'2:1234',close:'2:1218',more:'2:1194',up:'2:1199',home:'2:1235',right:'2:1193',left:'2:1196',search:'2:1215',image:'2:1246',grid:'2:1281',filter:'2:1219',sort:'2:1189',open:'2:1195',copy:'2:1207',fullscreen:'2:1265',collections:'2:1266',folder:'2:1247',back:'2:1200',fwd:'2:1198',check:'2:1211',bookmark:'2:1232'};
const NAV=await N('315:2');await NAV.loadAsync();const PG=await N('335:2');await PG.loadAsync();
const ROOT=await N('335:3'),BANK=await N('335:4');
const PILL=await N('68:70'),IB=await N('68:75'),ROW=await N('68:54'),ML=await N('315:63'),SH=await N('315:115'),DIV=await N('304:55'),TAB=await N('68:64');
const BTN={p:await N('304:56'),s:await N('304:60'),g:await N('304:64')};
const H={};for(const f of BANK.findAll(n=>n.type==='FRAME'&&/^(SM|XS)/.test(n.name)&&n.fills.length&&n.fills[0].type==='IMAGE'))H[f.name]=f.fills[0].imageHash;
const HDR={500:'326:13',1000:'326:185',1920:'326:356'};
const MD=W=>W===500?'m':W===1000?'d':'x';
const band=(name,gap='gap')=>{const f=AL('v',{name,gap});ROOT.insertChild(ROOT.children.indexOf(BANK),f);f.resize(3580,f.height);f.layoutSizingHorizontal='FIXED';f.layoutSizingVertical='HUG';return f;};
const pill=(p,label,o={})=>{const i=PILL.createInstance();p.appendChild(i);setP(i,{Label:label});if(o.prime){fillV(i,'prime');fillV(i.findOne(n=>n.type==='TEXT'),'on-color');}return i;};
const ic=async(p,k,c='text')=>{const m=await N(IC[k]);const i=m.createInstance();p.appendChild(i);const g=i.findOne(n=>n.type==='TEXT');if(g)fillV(g,c);return i;};
const ib=async(p,k)=>{const i=IB.createInstance();p.appendChild(i);setP(i,{Icon:IC[k]});return i;};
const btn=(p,role,label,k)=>{const i=BTN[role].createInstance();p.appendChild(i);const o={Label:label,'Show icon':!!k};if(k)o.Icon=IC[k];setP(i,o);return i;};
const img=(p,id,w,h,o={})=>{const f=figma.createFrame();f.name='Image · '+id;f.resize(w,h);f.fills=[{type:'IMAGE',imageHash:H[id],scaleMode:o.fit?'FIT':'FILL'}];p.appendChild(f);if(o.fillW)f.layoutSizingHorizontal='FILL';if(o.fillH)f.layoutSizingVertical='FILL';return f;};
const header=async(s,W,title)=>{const h=(await N(HDR[W])).clone();s.appendChild(h);h.layoutSizingHorizontal='FILL';h.name='Header · logo › '+title;const t=h.findOne(n=>n.type==='TEXT'&&n.parent.name==='Title text');if(t){await figma.loadFontAsync(t.fontName);t.characters=title;}return h;};
const screen=(c,W,H,name)=>{const s=AL('v',{name:name||'Screen '+W,w:W,h:H||100,clip:!!H});add(c,s);if(!H)s.layoutSizingVertical='HUG';mode(s,MD(W));fillV(s,'section-fill');return s;};
const kv=async(p,k,v,o={})=>{const r=AL('h',{name:'kv · '+k,gap:'text-gap'});add(p,r,'FILL');await tx(r,'small',k,{color:'muted',w:o.kw||110});await tx(r,o.code?'code':'small',v,{color:o.color||'text'});return r;};
const card=async(parent,title,body,o={})=>{const c=AL('v',{name:'Card · '+title,fill:'card-fill',pad:'pad',gap:'text-gap'});add(parent,c,o.hug?null:'FILL');if(o.rec){const pr=AL('h',{name:'Label',gap:'text-gap'});add(c,pr);pill(pr,'Recommended',{prime:1});}else if(o.kicker)await tx(c,'h4',o.kicker,{color:'muted'});await tx(c,o.ts||'h3',title);if(body)await tx(c,'body',body,{color:'muted'});return c;};
const item=async(parent,it)=>{if(it==='-'){const d=DIV.createInstance();add(parent,d,'FILL');return d;}
 if(typeof it==='string'&&it[0]==='#'){const l=ML.createInstance();add(parent,l,'FILL');setP(l,{Label:it.slice(1)});return l;}
 if(typeof it==='string')it={l:it};const r=ROW.createInstance();add(parent,r,'FILL');const p={Label:it.l,'Show caret':false,'Show icon':!!it.i,'Show meta':!!it.m};if(it.i)p.Icon=IC[it.i];if(it.m)p.Meta=it.m;setP(r,p);if(it.sel)fillV(r,'darken');return r;};
const sheet=async(parent,items)=>{const s=SH.createInstance();add(parent,s,'FILL');const sl=s.findAllWithCriteria({types:['SLOT']})[0];for(const c of [...sl.children])c.remove();for(const it of items)await item(sl,it);return s;};
// Real data (design public/results/shoulder-mouse/data.json, Dec 7). [id, title, cost, rank, pick]
const R2=[['SM2-01','Navigator','0.0144',8],['SM2-02','Navigator + headphones','0.0145',6],['SM2-03','Browline','0.0144',7],['SM2-04','Browline + headphones','0.0145',5],['SM2-05','Classic rectangular','0.0144',2,1],['SM2-06','Classic rectangular + headphones','0.0144',1,1],['SM2-07','Panto','0.0144',4],['SM2-08','Panto + headphones','0.0144',3]];
const R2P='Keep this exact mouse, pose, fur, colors and background; replace only the glasses with {style}. Change nothing else.';
// tile: ID pill (+ Pick) above the image, one line of data under it
const tile=async(p,g,w,o={})=>{const t=AL('v',{name:'Tile · '+g[0],gap:'text-gap'});add(p,t);t.resize(w,t.height);t.layoutSizingHorizontal='FIXED';t.layoutSizingVertical='HUG';
 const top=AL('h',{name:'Pills',gap:'text-gap'});add(t,top,'FILL');pill(top,g[0]);if(g[4])pill(top,'Pick',{prime:1});
 const im=img(t,g[0],w,Math.round(w*(o.ratio||1)));im.layoutSizingHorizontal='FILL';if(o.sel)strokeV(im,'prime',3);
 await tx(t,'small',(o.model||'GPT 2.5 edit')+' · low · $'+g[2],{color:o.sel?'text':'muted',trunc:1});return t;};
const grid=(p,name)=>{const g=AL('h',{name:name||'Grid',gap:'gap',wrap:1});add(p,g,'FILL');return g;};
const tw=(g,n)=>Math.floor((g.width-g.paddingLeft-g.paddingRight-(n-1)*g.itemSpacing)/n);
const row=async(num,title,cap)=>{const f=band(num+' · '+title,'pad');const hd=AL('v',{name:'Heading',gap:'text-gap'});add(f,hd);await tx(hd,'h2',num+' · '+title,{fill:false});await tx(hd,'body',cap,{color:'muted',w:1400});return f;};
const sub=async(rf,label,o={})=>{const s=AL('v',{name:label,gap:'gap'});add(rf,s);const lr=AL('h',{name:'Label',gap:'text-gap',align:'CENTER'});add(s,lr);await tx(lr,'label',label,{fill:false});if(o.rec)pill(lr,'Recommended',{prime:1});const r=AL('h',{name:'Widths',gap:80});add(s,r);r.counterAxisAlignItems='MIN';const cs={};for(const W of (o.widths||[500,1000,1920])){const c=AL('v',{name:String(W),gap:'text-gap'});add(r,c);await tx(c,'h4',String(W),{color:'muted',fill:false});cs[W]=c;}return cs;};
