import { mascota, efecto } from "./cosmeticos.js?v=20.5.0";
import { actitudes } from "./estilos.js?v=20.5.0";
import { cast, colors, decode, encode, palettes, portrait } from "./portrait.js?v=20.5.0";
import { desdeSala } from "./characters.js?v=20.5.0";

export const modes=[
 ['wave','Saludo',1,0,'¡Holaaa!'],['laugh','Risa',2,6,'JAJA'],['shock','Sorpresa',4,4,'¡¿Qué?!'],
 ['fear','Nervios',7,8,'¡Auxilio!'],['sus','Sospecha',3,5,'Mmm…'],['win','Victoria',6,1,'¡Gané!'],
 ['sad','Derrota',8,8,'Nooo…'],['cool','Racha',1,3,'¡Otra más!'],['sleep','Bostezo',2,4,'Zzz…']
]
const stroke='#121933'
function face(o,i){
 const m=modes[i]
 return portrait({...o,...(m?{eye:m[2],mouth:m[3],lens:i===7?2:o.lens,...gestoPersonal(o,i)}:{})},true)
}
// La personalidad solo interpreta un gesto público. Nunca cambia el perfil.
export function gestoPersonal(o,k) {
 if(k===6 && o.mood===5)return {eye:3,mouth:8};
 if(k===5 && o.mood===3)return {eye:2,mouth:4};
 if(k===1 && o.mood===4)return {eye:2,mouth:7};
 if(k===3 && o.mood===2)return {eye:3,mouth:3};
 return null;
}
export function actitud(sel) {
 return decode(sel)?.mood ?? 0;
}
export const gestoPropio = sel => actitudes[actitud(sel)][3];
export function figure(sel,k=-1,host=false){
 const o=decode(desdeSala(sel)), piezas=face(o,k), fill=(o.pet?palettes.fur:palettes.skin)[o.pet?o.fur:o.skin],shirt=piezas.tela
 const cruzado=o.mood===5 && (k===6 || k===3);
 const brazos=cruzado?`<g stroke-width="2.6"><path d="M37 101Q19 115 42 121L73 112L70 104L42 110Z" fill="${shirt}"/><circle cx="73" cy="108" r="6" fill="${fill}"/><path d="M83 101Q101 115 78 121L47 112L50 104L78 110Z" fill="${shirt}"/><circle cx="47" cy="108" r="6" fill="${fill}"/><path d="M82 43q5 1 5 6m10 -6q-5 1 -5 6M82 59q5 -1 5 -6m10 6q-5 -1 -5 -6" stroke="#ec4a42" fill="none"/></g>`:"";
 const hand='<path d="M78 97Q93 101 92 119L80 120Q78 111 73 105Z" fill="'+shirt+'"/><circle cx="86" cy="120" r="7.5" fill="'+fill+'"/>'
 return `<svg class="fp-figura" data-humor="${o.mood}" data-gesto="${k}" data-entrada="${o.entry}" aria-hidden="true" viewBox="-8 -13 136 179" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">
 <ellipse cx="60" cy="151" rx="53" ry="13" fill="${stroke}"/>
 <ellipse cx="60" cy="147" rx="53" ry="13" fill="${shirt}"/>
 <ellipse cx="60" cy="146" rx="39" ry="8" fill="#11193340" stroke="none"/>
 <g class="actor"><g fill="#3e4263"><path d="M39 116h42l-4 25H64l-4-14-4 14H43Z"/></g>
 <path d="M56 139q-19-7-22 6q8 6 22 2Z M64 139q19-7 22 6q-8 6-22 2Z" fill="white"/>
 <g class="body"><g ${cruzado?'display="none"':""}><g transform="translate(120 0) scale(-1 1)"><g class="arm left">${hand}</g></g><g class="arm right">${hand}</g></g>
 <path d="M41 90Q34 99 34 122Q60 131 86 122Q86 99 79 90Z" fill="${shirt}"/>
 <g class="estampa"><g transform="translate(12 19) scale(.8 .84)">${piezas.design}</g></g>
 <g class="head">${piezas.head.replace("M18 91Q8 21 57 19Q111 15 102 91Q89 107 18 91Z","M19 89Q8 21 57 19Q111 15 101 89Q90 95 80 88H40Q26 95 19 89Z")}
 ${cruzado?"":k===3?'<path fill="#6acafa" d="M92 43q-14 18 0 18q12 0 0-18Z"/>':k===6?'<path fill="#8de3ff" d="M38 70q-8 16 0 16q8 0 0-16Z"/>':k===8?'<path d="M35 63h14m22 0h14" stroke-width="6"/>':''}</g>
 ${brazos}</g></g>
 ${mascota(o.buddy)}${efecto(o.aura)}
 ${host?'<g class="crown"><path fill="#ffcd35" d="M38 10L34-7 50 0 60-11 70 0 86-7 82 10Z"/><path d="M41 6H79" stroke="#f4972e"/><circle fill="#ff6950" r="3" cx="60" cy="2"/></g>':''}</svg>`
}
export function icon(k){
 const col=['#ffcb42','#ff9cc0','#68dbea','#bdabfd','#a4dc67','#ffcf43','#8bc8ff','#ff9775','#cca6e8'][k]
 const x=face({...cast[1],pet:0,style:0,hat:0},k).head
 const feature=x.slice(x.indexOf('<g class="ojitos">'))
 return `<svg aria-hidden="true" viewBox="16 24 88 86" stroke="${stroke}" stroke-width="4" stroke-linecap="round"><circle fill="${col}" cx="60" cy="67" r="40"/>${feature}</svg>`
}

export function expresion(sel, k) {
 const o = decode(desdeSala(sel)), m = modes[k];
 return m ? encode({...o,eye:m[2],mouth:m[3],...gestoPersonal(o,k)}) : sel;
}
export const banderas = '<svg viewBox="0 0 600 72" aria-hidden="true">'+'<g stroke="#121933" stroke-width="2.5" stroke-linejoin="round">'+[0,300].map((x,j)=>'<g transform="translate('+x+' -8)"><path d="M0 0 Q150 65 300 0" fill="none"/>'+Array.from({length:7},(_,i)=>{
 const a=(i+.5)/7;return '<path transform="translate('+a*300+' '+130*a*(1-a)+') rotate('+(1-2*a)*23+')" d="M-15 0H15L0 26Z" fill="'+colors[[0,5,3,2,4,6,7][(i+j*2)%7]]+'"/>'
}).join('')+'</g>').join('')+'</g>'+'</svg>';

// Solo usamos posiciones públicas del marcador final.
export function ganadores(panel,turno) {
  if(!panel?.valores)return [];
  if(panel.tipo==="vidas")return [turno];
  const max=Math.max(...panel.valores);
  if(!max || panel.valores.every(x=>x===max))return [];
  return panel.valores.flatMap((v,i)=>v!==max?[]:panel.equipos?.[i] || [i]);
}

// Solo usamos señales públicas. Un rol o una respuesta privada nunca decide la cara.
export function gestoMesa(juego, vista) {
  const { fase, efecto } = vista;
  if (juego === "el-impostor") return 4;
  if (fase === "bomba") return 3;
  if (fase === "describe") {
    if (efecto?.accion === "acierto") return 5;
    if (efecto?.accion === "anular") return 2;
    if (efecto?.accion === "pasar") return 6;
  }
  if (fase === "actuar") return efecto?.racha >= 2 ? 7 : efecto?.racha ? 5 : 1;
  if (fase === "preguntar" || fase === "predice") return 4;
  if (fase === "dibujar") return 7;
  if (fase === "revela" || fase === "identidad" || fase === "cuadro") return 2;
  if (fase === "listo") return 0;
  return -1;
}

// Los asientos se calculan con el descarte y los recuentos que ya ve la sala.
export function gestoCartas(anterior, mesa, i) {
  const activo = i === mesa.turn;
  if (activo && mesa.debt) return mesa.debt >= 5 ? "enfado" : "fear";
  if (anterior?.match === mesa.match && anterior.seq + 1 === mesa.seq &&
      anterior.people.length === mesa.people.length) {
    if (mesa.counts[i] > anterior.counts[i]) return anterior.debt ? "sad" : "shock";
    if (mesa.top.id !== anterior.top.id) {
      if (mesa.top.valor === "bloqueo" &&
          i === (anterior.turn + anterior.direction + mesa.people.length) % mesa.people.length)
        return "shock";
      if (i === anterior.turn && mesa.debt) return "laugh";
      if (mesa.top.valor === "giro" && !activo) return "sus";
    }
  }
  if (mesa.counts[i] === 1) return "cool";
  return activo ? "sus" : "";
}

export function gestoPuntos(panel, i, fin) {
  const {valores, aciertos, nombres, tipo} = panel;
  if (aciertos?.includes(nombres[i])) return "win";
  if (tipo === "vidas" && valores[i] === 0) return "sad";
  if (fin && !valores.every(n=>n===valores[0]))
    return valores[i] === Math.max(...valores) ? "win" : "sad";
  return tipo === "vidas" && valores[i] === 1 ? "fear" : "";
}
