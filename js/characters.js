// Personajes (Etapa 2): carga del catálogo (data/characters.json) y dibujo de un personaje armado por piezas.
// Un personaje ("sel") es { cuerpo, color, ropa, sombrero, cara, objeto }: ids del catálogo, o null para "sin pieza".
const CAMPOS = ["cuerpo", "color", "ropa", "sombrero", "cara", "objeto"];
const OPCIONALES = { ropa: "ropas", sombrero: "sombreros", cara: "caras", objeto: "objetos" };
let datos = null;

/* ---------- color ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mez = (h, t, k) => { const a = rgb(h), b = rgb(t); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const FILTROS = { osc: (h, k) => mez(h, "#000000", k / 100), clr: (h, k) => mez(h, "#ffffff", k / 100) };
// Las plantillas del catálogo usan {c} (color elegido), {c-osc20} (20% más oscuro), {c-clr70} (70% más claro)...
const plantilla = (txt, hex) => txt.replace(/\{c(?:-(osc|clr)(\d+))?\}/g, (_, f, k) => f ? FILTROS[f](hex, +k) : hex);

/* ---------- catálogo ---------- */
export async function cargarCatalogo() {
  if (datos) return datos;
  let json;
  try {
    const r = await fetch("data/characters.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    json = await r.json();
  } catch (err) {
    throw new Error(`No se pudo leer data/characters.json (${err.message}). Si abriste index.html con doble clic, usa un servidor local (ver README).`);
  }
  validar(json);
  datos = json;
  return datos;
}
export const catalogo = () => datos;

function problemas(d, sel) {
  if (!sel || typeof sel !== "object") return "no es válido";
  if (!d.cuerpos[sel.cuerpo]) return `usa un cuerpo que no existe (${sel.cuerpo})`;
  if (!d.colores.some(c => c.id === sel.color)) return `usa un color que no existe (${sel.color})`;
  for (const [campo, coleccion] of Object.entries(OPCIONALES))
    if (sel[campo] != null && !d[coleccion][sel[campo]]) return `usa ${campo} que no existe (${sel[campo]})`;
  return "";
}
function validar(d) {
  const faltan = ["colores", "cuerpos", "ropas", "sombreros", "caras", "objetos", "listos"].filter(k => !d || !d[k]);
  if (faltan.length) throw new Error(`data/characters.json: faltan las secciones ${faltan.join(", ")}.`);
  if (!d.listos.length) throw new Error("data/characters.json: la lista 'listos' está vacía.");
  for (const l of d.listos) {
    const m = problemas(d, l.sel);
    if (m) throw new Error(`data/characters.json: el personaje listo "${l.nombre}" ${m}.`);
  }
}

/* ---------- selección ---------- */
export const igual = (a, b) => CAMPOS.every(k => (a[k] || null) === (b[k] || null)
  || (k === "ropa" && !datos.cuerpos[a.cuerpo].ropa && !datos.cuerpos[b.cuerpo].ropa));
export const listoDe = sel => datos.listos.find(l => igual(l.sel, sel)) || null;
const azar = a => a[Math.floor(Math.random() * a.length)];

// Devuelve el personaje guardado si sigue siendo válido con el catálogo actual; si no, null.
export function normalizar(sel) {
  if (!sel || problemas(datos, sel)) return null;
  return Object.fromEntries(CAMPOS.map(k => [k, sel[k] ?? null]));
}
// En la sala se guarda solo lo que el personaje lleva puesto; al leerlo se valida contra el catálogo (nunca se dibuja texto ajeno).
export const paraSala = sel => Object.fromEntries(CAMPOS.filter(k => sel[k] != null).map(k => [k, sel[k]]));
export const desdeSala = obj => normalizar(obj) || { ...datos.listos[0].sel };
export const azarListo = () => ({ ...azar(datos.listos).sel });
export function azarSel() {
  const cuerpo = azar(Object.keys(datos.cuerpos));
  return { cuerpo, color: azar(datos.colores).id,
    ropa: datos.cuerpos[cuerpo].ropa ? azar(Object.keys(datos.ropas)) : null,
    sombrero: Math.random() < .85 ? azar(Object.keys(datos.sombreros)) : null,
    cara: Math.random() < .55 ? azar(Object.keys(datos.caras)) : null,
    objeto: Math.random() < .5 ? azar(Object.keys(datos.objetos)) : null };
}

export function resumen(sel) {
  const nombre = (col, id) => id && datos[col][id] ? datos[col][id].nombre : "—";
  const cuerpo = datos.cuerpos[sel.cuerpo];
  return `${cuerpo.nombre} · ${datos.colores.find(c => c.id === sel.color).nombre} · Ropa: ${cuerpo.ropa ? nombre("ropas", sel.ropa) : "no aplica"} · Sombrero: ${nombre("sombreros", sel.sombrero)} · Cara: ${nombre("caras", sel.cara)} · Objeto: ${nombre("objetos", sel.objeto)}`;
}

/* ---------- dibujo ---------- */
function dibujoOriginal(sel) {
  const B = datos.cuerpos[sel.cuerpo], hex = datos.colores.find(c => c.id === sel.color).hex, t = s => plantilla(s || "", hex);
  const R = B.ropa && sel.ropa ? datos.ropas[sel.ropa] : null, H = sel.sombrero ? datos.sombreros[sel.sombrero] : null;
  const C = sel.cara ? datos.caras[sel.cara] : null, O = sel.objeto ? datos.objetos[sel.objeto] : null;
  const aj = B.ropaAjuste || { dy: 0, s: 1 };
  const ropa = g => g ? `<g transform="translate(60 ${97 + aj.dy}) scale(${aj.s}) translate(-60 -97)">${g}</g>` : "";
  const gorro = g => g ? `<g transform="translate(60 ${B.sombrero.y}) scale(${B.sombrero.s})">${g}</g>` : "";
  const cara = g => g ? `<g transform="translate(60 ${B.ojo})">${g}</g>` : "";
  const objeto = g => g ? `<g transform="translate(${B.mano[0]} ${B.mano[1]})">${g}</g>` : "";
  return ropa(R && R.atras) + t(B.atras) + gorro(H && H.atras) + t(B.base) + ropa(R && R.frente) + t(B.brazos) + t(B.cabeza)
    + cara(C && C.frente) + gorro(H && H.frente) + objeto(O && O.frente);
}
// El título (a menudo el nombre de otro jugador) se escapa: entra en un atributo HTML y no debe poder cerrarlo ni agregar código.
const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const svg = (sel, titulo = "Personaje") => `<svg viewBox="0 0 120 130" role="img" aria-label="${escapar(titulo)}">${dibujo(sel)}</svg>`;

let sequence=0;function shade(hex,k){return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')}
function avatarPocket(sel,exp='normal',mode='',still=false){
const id='a'+(++sequence),c=sel.cuerpo==='pantera'&&sel.color==='violeta'?'#494257':datos.colores.find(x=>x.id===sel.color)?.hex||'#f6bd90',d=shade(c,.73),b=sel.cuerpo,R=sel.ropa,H=sel.sombrero,F=sel.cara,O=sel.objeto;
const st='stroke="#20182a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
const grad=(a,z)=>'<linearGradient id="'+id+a+'" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="'+z+'"/><stop offset="1" stop-color="'+shade(z,.76)+'"/></linearGradient>';
const g=a=>'url(#'+id+a+')';
const fabrics={rey:'#f3f1df',reina:'#a688f0',payaso:'#6edca4',mago:'#7852c6',dj:'#273849',pirata:'#b53e56',urbana:'#363039',andino:'#d95c54'};
const cloth=fabrics[R]||'#9e8ece';
let ears='',tail='',face='',head='',hat='',clothes='',obj='';
if(b==='gato'||b==='zorra'||b==='pantera'){ears='<path d="M56 68 Q39 43 44 22 Q63 24 80 44 M121 44 Q137 24 157 23 Q162 44 145 69" fill="'+g('skin')+'" '+st+'/><path d="M53 48 52 32 70 47M130 47 149 32 148 48" fill="#e9a1aa"/>';tail='<path d="M130 158 Q178 169 173 126" fill="none" stroke="#20182a" stroke-width="17" stroke-linecap="round"/><path d="M130 158 Q178 169 173 126" fill="none" stroke="'+d+'" stroke-width="12" stroke-linecap="round"/>';}
if(b==='venado'){ears='<path d="M65 62 Q35 65 35 43 Q53 36 75 51 M135 62 Q165 65 165 43 Q147 36 125 51" fill="'+c+'" '+st+'/><path d="M78 47 Q67 30 63 8 M69 26 52 17 M122 47 Q133 30 137 8 M131 26 148 17" fill="none" stroke="#5d4036" stroke-width="7" stroke-linecap="round"/>';}
if(b==='humano'){ears='<ellipse cx="51" cy="79" rx="9" ry="13" fill="'+d+'" '+st+'/><ellipse cx="149" cy="79" rx="9" ry="13" fill="'+d+'" '+st+'/>';}
if(b==='monstruo'){ears='<path d="M57 56 45 27 82 43 M118 43 154 27 143 56" fill="#ffe4a2" '+st+'/>';}
if(b==='robot'){head='<rect x="49" y="38" width="102" height="76" rx="23" fill="'+g('skin')+'" '+st+'/><rect x="60" y="51" width="80" height="48" rx="13" fill="#253344" '+st+'/><path d="M100 38V24" stroke="#20182a" stroke-width="5"/><circle cx="100" cy="20" r="6" fill="#ffce46" '+st+'/>';}
else if(b==='fantasma'){head='<path d="M50 94V74Q50 35 100 35Q150 35 150 74V99Q141 113 131 104Q114 119 100 106Q84 119 72 104Q59 116 50 102Z" fill="'+g('skin')+'" '+st+'/>';}
else{head='<path d="M51 74 Q48 37 100 35 Q152 37 149 74 Q153 111 100 116 Q47 111 51 74Z" fill="'+g('skin')+'" '+st+'/><path d="M62 56 Q78 41 101 44" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".2" fill="none"/>';}
const eye=b==='robot'?'#75efff':'#2b2232',eyeA=exp==='feliz'?'<path d="M74 74q8-10 16 0M110 74q8-10 16 0" fill="none" stroke="'+eye+'" stroke-width="4" stroke-linecap="round"/>':exp==='sorpresa'?'<ellipse cx="82" cy="74" rx="8" ry="11" fill="#fff"/><ellipse cx="118" cy="74" rx="8" ry="11" fill="#fff"/><circle cx="82" cy="75" r="4" fill="'+eye+'"/><circle cx="118" cy="75" r="4" fill="'+eye+'"/>':'<ellipse cx="82" cy="74" rx="4.5" ry="7" fill="'+eye+'"/><ellipse cx="118" cy="74" rx="4.5" ry="7" fill="'+eye+'"/>';
if(['gato','zorra','pantera','venado'].includes(b))face+='<path d="M58 86Q76 77 100 91Q124 77 142 86Q136 111 100 112Q64 111 58 86Z" fill="'+(b==='pantera'?'#827589':'#fff0d8')+'"/><path d="M94 86Q100 82 106 86L100 92Z" fill="#2b2232"/>';
else if(b!=='robot')face+='<path d="M97 84q-3 5 5 4" stroke="'+d+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
face+=eyeA+(exp==='sorpresa'?'<ellipse cx="100" cy="99" rx="6" ry="8" fill="#2b2232"/>':exp==='nervioso'?'<path d="M93 100q7-8 14 0" fill="none" stroke="#2b2232" stroke-width="3" stroke-linecap="round"/>':'<path d="M91 96q9 12 18 0" fill="none" stroke="#2b2232" stroke-width="3" stroke-linecap="round"/>');
if(b==='humano'&&H!=='bufon'&&R!=='mago')face='<path d="M53 64Q50 33 95 34Q135 30 148 55L146 65Q135 50 116 53Q90 68 69 51L60 71Z" fill="#392b3c" '+st+'/>'+face;
if(exp==='nervioso')face+='<path d="M136 60q13 11 4 18q-8 0-4-18" fill="#71e0f9"/>';
if(F==='gafas')face+='<rect x="68" y="65" width="27" height="20" rx="6" fill="#152332" '+st+'/><rect x="105" y="65" width="27" height="20" rx="6" fill="#152332" '+st+'/><path d="M95 73h10M73 69h10M110 69h10" stroke="#6effc0" stroke-width="2.5"/>';
if(F==='bigote')face+='<path d="M82 94Q91 86 100 93Q109 86 118 94Q111 103 100 98Q89 103 82 94" fill="#392b31"/>';
if(F==='parche')face+='<path d="M55 57 144 86" stroke="#20182a" stroke-width="4"/><ellipse cx="118" cy="76" rx="13" ry="11" fill="#20182a"/>';
if(F==='barba')face+='<path d="M72 93Q100 108 128 93Q121 131 100 137Q79 131 72 93" fill="#f6f3f7" '+st+'/><path d="M93 104q7 5 14 0" stroke="#322333" stroke-width="3" fill="none"/>';
if(F==='nariz')face+='<circle cx="100" cy="86" r="8" fill="#f36072" '+st+'/>';
if(H==='corona')hat='<path d="M67 39 63 12 83 22 100 7 117 22 137 12 133 39Z" fill="#ffce46" '+st+'/><path d="M72 33H128" stroke="#ffeaa0" stroke-width="3"/><circle cx="100" cy="25" r="5" fill="#ff6070"/>';
if(H==='tiara')hat='<path d="M65 39 78 17 89 27 100 9 111 27 122 17 135 39Z" fill="#c9b9f8" '+st+'/><circle cx="100" cy="30" r="6" fill="#ff72a4"/>';
if(H==='bufon')hat='<path d="M55 48Q30 22 45 9Q74 9 100 35Q124 4 156 9Q168 29 145 48Z" fill="#ff72a4" '+st+'/><path d="M100 35Q124 4 156 9Q168 29 145 48H100Z" fill="#62ddf4" '+st+'/><circle cx="45" cy="9" r="7" fill="#ffce46" '+st+'/><circle cx="156" cy="9" r="7" fill="#ffce46" '+st+'/>';
if(H==='mago')hat='<path d="M70 40 93 3 130 40Z" fill="#7555cc" '+st+'/><ellipse cx="100" cy="42" rx="55" ry="9" fill="#8c72ed" '+st+'/><path d="M94 20l4-7 4 7 8 2-8 4-4 7-4-7-8-4z" fill="#ffce46"/>';
if(H==='audifonos')hat='<path d="M51 75Q45 28 100 27Q155 28 149 75" fill="none" stroke="#1e2637" stroke-width="10"/><rect x="43" y="61" width="16" height="29" rx="6" fill="#5ee6b9" '+st+'/><rect x="141" y="61" width="16" height="29" rx="6" fill="#5ee6b9" '+st+'/>';
if(H==='pirata')hat='<path d="M50 48Q42 20 67 25Q100 9 133 25Q158 20 150 48Z" fill="#342b3c" '+st+'/><text x="100" y="38" text-anchor="middle" font-size="20" fill="#fff8e7">✦</text>';
if(H==='fiesta'||H==='cumple')hat='<path d="M67 41 100 3 133 41Z" fill="#ff72a4" '+st+'/><path d="M84 23 113 23M73 34h51" stroke="#ffce46" stroke-width="5"/><circle cx="100" cy="4" r="5" fill="#ffce46" '+st+'/>';
if(H==='chullo')hat='<path d="M50 59Q50 21 100 20Q150 21 150 59L139 86 130 58H70L61 86Z" fill="#e75c69" '+st+'/><path d="M55 45h91M64 34h73" stroke="#ffce46" stroke-width="5"/><circle cx="100" cy="17" r="8" fill="#79df9b" '+st+'/>';
if(H==='gorra')hat='<path d="M54 53Q54 24 96 25Q139 25 144 53Z" fill="#62ddf4" '+st+'/><path d="M86 53Q140 43 162 56Q148 68 86 57Z" fill="#3b8daa" '+st+'/>';
clothes='<path d="M77 115Q100 106 123 115L132 156Q100 164 68 156Z" fill="'+g('cloth')+'" '+st+'/><path d="M76 122q24 15 48 0" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>';
if(R==='mago'||R==='reina')clothes='<path d="M80 115Q100 108 120 115L138 168Q100 181 62 168Z" fill="'+g('cloth')+'" '+st+'/><path d="M87 128l4-7 4 7 7 3-7 3-4 7-4-7-7-3z M111 150l3-5 3 5 5 2-5 3-3 5-3-5-5-3z" fill="#ffce46"/>';
if(R==='rey')clothes='<path d="M76 115 61 169 139 169 124 115" fill="#b84457" '+st+'/>'+clothes+'<path d="M100 139q-15-16-17-4q0 8 17 16q17-8 17-16q-2-12-17 4" fill="#de465c"/>';
if(R==='dj')clothes+='<path d="M93 120v35M107 120v35" stroke="#6effc0" stroke-width="3"/><path d="M80 142h40v11H80z" fill="#152332"/>';
if(R==='payaso')clothes+='<circle cx="87" cy="133" r="5" fill="#fff"/><circle cx="113" cy="145" r="5" fill="#fff"/><circle cx="96" cy="153" r="4" fill="#ffce46"/><path d="M84 114 100 122 116 114 116 127 100 122 84 127Z" fill="#ff72a4" '+st+'/>';
if(R==='pirata')clothes+='<path d="M78 129h44M74 141h52M72 153h56" stroke="#fff3dc" stroke-width="4"/><path d="M81 116 118 158" stroke="#402d31" stroke-width="5"/>';
if(R==='urbana')clothes='<path d="M78 115q22-8 44 0l4 25H74Z" fill="#25212b" '+st+'/><path d="M77 149h46l10 19H67Z" fill="#b1a0b7" '+st+'/><path d="M86 152v13M100 152v16M114 152v13" stroke="#79677a" stroke-width="2"/>';
if(R==='andino')clothes+='<path d="M77 126h46M73 137h54M70 148h60" stroke="#ffd76a" stroke-width="4"/><path d="M92 116v40" stroke="#fff3dc" stroke-width="3"/>';
if(O==='dado')obj='<g transform="translate(151 148) rotate(12)"><rect width="25" height="25" rx="5" fill="#fff8e7" '+st+'/><g fill="#20182a"><circle cx="6" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12.5" cy="12.5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/></g></g>';
if(O==='carta')obj='<g transform="translate(151 119) rotate(13)"><rect width="25" height="36" rx="4" fill="#fff8e7" '+st+'/><text x="12" y="23" fill="#df4b76" text-anchor="middle" font-size="17" font-weight="900">A</text></g>';
if(O==='globo')obj='<path d="M155 148Q170 110 157 65" stroke="#eee" stroke-width="2" fill="none"/><ellipse cx="157" cy="48" rx="16" ry="20" fill="#ff72a4" '+st+'/>';
if(O==='cartera')obj='<path d="M150 144q12-19 24 0" stroke="#2a2230" stroke-width="4" fill="none"/><rect x="148" y="144" width="29" height="24" rx="6" fill="#ff72a4" '+st+'/>';
return '<svg class="avatar-pocket '+mode+(still?' static':'')+'" viewBox="16 -4 180 210" role="img" aria-label="Avatar"><defs>'+grad('skin',c)+grad('cloth',cloth)+'</defs><ellipse cx="100" cy="191" rx="43" ry="7" fill="#120e1a" opacity=".55"/><g class="bodymove">'+tail+'<g '+st+'><path d="M80 155h17v29H80zM103 155h17v29h-17z" fill="#454057"/><path d="M80 177Q66 178 68 187Q80 194 98 188V179ZM120 177Q134 178 132 187Q120 194 102 188V179Z" fill="#fff4e6"/><path d="M77 121Q60 127 57 149L68 155 87 131M123 121Q140 127 143 149L132 155 113 131" fill="'+g('cloth')+'"/><ellipse cx="63" cy="150" rx="9" ry="10" fill="'+c+'"/><ellipse cx="137" cy="150" rx="9" ry="10" fill="'+c+'"/><path d="M91 105h18v14H91z" fill="'+d+'"/></g>'+clothes+'<g class="headmove">'+ears+head+face+hat+'</g>'+obj+'</g></svg>';
}

export function dibujo(sel) { const B=datos.cuerpos[sel.cuerpo]; return avatarPocket({...sel,ropa:B.ropa?sel.ropa:null}, "normal", "", true).replace('viewBox="16 -4 180 210"','x="0" y="0" width="120" height="130" viewBox="16 -4 180 210"'); }
