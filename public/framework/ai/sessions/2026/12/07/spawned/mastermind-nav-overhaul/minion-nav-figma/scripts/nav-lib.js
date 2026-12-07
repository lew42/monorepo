// Compact helper for the Navigation page scripts (Lew42 v3). Pasted at the top of each use_figma call.
// Trimmed from design/figma/figma-lib.js: variables, text styles, fonts, AL frames, text, modes, rows.
const V={},COLS={};for(const c of await figma.variables.getLocalVariableCollectionsAsync()){COLS[c.name]=c;for(const id of c.variableIds){const v=await figma.variables.getVariableByIdAsync(id);V[v.name]=v;}}
const TS={};for(const s of await figma.getLocalTextStylesAsync())TS[s.name]=s;
await Promise.all([['Montserrat','Black'],['Montserrat','Bold'],['Montserrat','SemiBold'],['Montserrat','Medium'],['Material Icons','Regular'],['Inter','Regular'],['JetBrains Mono','Regular']].map(([family,style])=>figma.loadFontAsync({family,style})));
const paint=vn=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',V[vn]);
const fillV=(n,vn)=>{n.fills=vn?[paint(vn)]:[];return n;};
const strokeV=(n,vn,s)=>{n.strokes=[paint(vn)];n.strokeAlign='INSIDE';if(s){n.strokeTopWeight=s[0];n.strokeRightWeight=s[1];n.strokeBottomWeight=s[2];n.strokeLeftWeight=s[3];}else n.strokeWeight=1;return n;};
const bind=(n,p,vn)=>{if(vn==null)return;if(typeof vn==='number')n[p]=vn;else n.setBoundVariable(p,V[vn]);};
const pad=(n,p)=>{if(p==null)return;const a=Array.isArray(p)?(p.length===2?[p[0],p[1],p[0],p[1]]:p):[p,p,p,p];['paddingTop','paddingRight','paddingBottom','paddingLeft'].forEach((k,i)=>bind(n,k,a[i]));};
const AL=(dir,o={})=>{const f=figma.createAutoLayout(dir==='h'?'HORIZONTAL':'VERTICAL');f.name=o.name||'Frame';f.fills=[];if(o.fill)fillV(f,o.fill);pad(f,o.pad);bind(f,'itemSpacing',o.gap);if(o.align)f.counterAxisAlignItems=o.align;if(o.just)f.primaryAxisAlignItems=o.just;if(o.w||o.h){f.resize(o.w||f.width,o.h||f.height);f.layoutSizingHorizontal=o.w?'FIXED':'HUG';f.layoutSizingVertical=o.h?'FIXED':'HUG';}f.clipsContent=!!o.clip;if(o.r)f.cornerRadius=o.r;return f;};
const add=(p,c,sx,sy)=>{p.appendChild(c);if(sx)c.layoutSizingHorizontal=sx;if(sy)c.layoutSizingVertical=sy;return c;};
const tx=async(p,style,chars,o={})=>{const t=figma.createText();await t.setTextStyleIdAsync(TS[style].id);t.characters=chars;fillV(t,o.color||'text');t.name=o.name||chars.slice(0,30);p.appendChild(t);if(o.w){t.resize(o.w,t.height);t.textAutoResize='HEIGHT';}else if(o.fill!==false){t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';}if(o.max)t.maxWidth=o.max;if(o.trunc){t.textTruncation='ENDING';t.maxLines=1;}return t;};
const MODES={light:'1:1',dark:'1:2',d:'1:4',m:'1:3',x:'1:5'};
const mode=(n,...ms)=>{for(const m of ms)n.setExplicitVariableModeForCollection((m==='light'||m==='dark')?COLS['Lew42 v3 - Color Mode']:COLS['Lew42 v3 - Scale'],MODES[m]);return n;};
const N=id=>figma.getNodeByIdAsync(id);
const setP=(i,props)=>{const cp=i.componentProperties;const keys=Object.keys(cp);const o={};for(const [n,v] of Object.entries(props)){const k=keys.find(k=>k.split('#')[0]===n);if(!k)throw new Error('no prop '+n+' on '+i.name);o[k]=v;}i.setProperties(o);return i;};
const glyph=(i,c)=>{const g=i.findOne(n=>n.type==='TEXT');if(g)fillV(g,c);return i;};
const IC={star:'2:1234',close:'2:1218',more:'2:1194',less:'2:1191',insights:'2:1267',up:'2:1199',home:'2:1235',right:'2:1193',search:'2:1215',menu:'2:1223',label:'2:1229'};
const ROW=await N('68:54'),IB=await N('68:75'),DIV=await N('304:55');
// item: '#Label' = group label; 'Text' = row; {l,i,m,sel} = row with icon key, meta, selected; '-' = divider
const item=async(parent,it,ML)=>{if(it==='-'){const d=DIV.createInstance();add(parent,d,'FILL');return d;}
 if(typeof it==='string'&&it[0]==='#'){const l=ML.createInstance();add(parent,l,'FILL');setP(l,{Label:it.slice(1)});return l;}
 if(typeof it==='string')it={l:it};const r=ROW.createInstance();add(parent,r,'FILL');const p={Label:it.l,'Show caret':false,'Show icon':!!it.i,'Show meta':!!it.m};if(it.i)p.Icon=IC[it.i];if(it.m)p.Meta=it.m;setP(r,p);if(it.sel)fillV(r,'darken');return r;};
