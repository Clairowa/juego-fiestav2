import { estilos, baseEstilo } from "./estilos.js?v=20.5.0";
import { disfraces, ink, path, oval, pair, pelo, animales, ojos, bocas, rasgos, lentes, extras, estampas } from "./cosmeticos.js?v=20.5.0";

export const colors = [
  "#ff604c",
  "#1ac6ae",
  "#ff84b1",
  "#3258e4",
  "#9ee34f",
  "#ffc637",
  "#b391ed",
  "#fe9840",
  "#9cdaf7", "#ffacc9", "#58b783", "#ed455f",
  "#8064d6", "#fdf4e5", "#41435b", "#a6f0ce",
];
export const palettes = {
  skin: ["#ffdaaf", "#f5a971", "#c4774e", "#945338", "#713c31", "#ffe6d9", "#ebb98e", "#b46b42", "#814325", "#4e2b26"],
  fur: ["#f69b1d", "#faf3df", "#bc8052", "#776689", "#ff9fba", "#74bbdf", "#d96532", "#48455a", "#e6bd7e", "#95de8e", "#f6cd49", "#c2adf1"],
  dye: ["#322439", "#814130", "#dd7335", "#ffd05f", "#ec709c", "#7060bf",
    "#121323", "#53392b", "#b17a47", "#fbecbe", "#f9f6f0", "#aebcc8",
    "#235daa", "#1ab497", "#a32e47", "#b896f9"],
  shirt: colors,
  bg: colors,
};
const preset = (pet, style, hue, eye, mouth, hat, lens, shirt, bg) => ({
  pet,
  style,
  skin: hue,
  fur: hue,
  dye: hue,
  eye,
  mouth,
  hat,
  lens,
  shirt,
  bg,
  print: shirt % 6,
  detail: 0,
  ...baseEstilo,
});
export const cast = [
  preset(1, 0, 0, 0, 0, 1, 0, 6, 6),
  preset(0, 1, 2, 1, 1, 0, 0, 5, 1),
  preset(1, 1, 1, 2, 2, 0, 1, 3, 2),
  preset(0, 2, 3, 0, 3, 3, 0, 0, 3),
  preset(1, 2, 2, 3, 0, 2, 0, 2, 4),
  preset(0, 0, 1, 4, 1, 0, 2, 1, 5),
];

// Ejemplos para la portada, el vestidor y los invitados locales. El reparto
// original de arriba sigue intacto porque también convierte perfiles antiguos.
export const invitados = [
  {...cast[0],style:15,fur:2,hat:0,shirt:8,bg:15,print:23},
  {...cast[1],style:15,dye:7,eye:14,mouth:9,hat:17,detail:1,shirt:1,print:16,bg:5},
  {...cast[3],style:18,dye:0,eye:9,mouth:15,hat:0,detail:2,shirt:5,print:19,bg:2},
  {...cast[2],style:23,fur:9,lens:0,eye:11,shirt:12,print:18,bg:8},
  {...cast[1],style:17,skin:0,dye:14,eye:0,detail:10,shirt:4,print:25,bg:6},
  {...cast[5],style:22,skin:4,dye:6,eye:0,mouth:0,lens:10,shirt:11,print:26,bg:1},
  {...cast[0],style:14,fur:1,hat:0,eye:2,shirt:0,print:16,bg:3},
  {...cast[1],style:19,dye:5,eye:14,hat:22,shirt:8,print:22,bg:2},
  {...cast[5],style:16,dye:8,hat:0,eye:9,detail:7,lens:0,shirt:14,print:14,bg:7},
  {...cast[0],style:20,fur:5,hat:0,eye:12,shirt:13,print:17,bg:1}
];

// Los ejemplos y los invitados nuevos muestran las opciones del vestidor.
// Los perfiles que ya están guardados no se vuelven a sortear.
export const grupoEjemplo=invitados.map((o,i)=>({
  ...o,mood:i%5+1,entry:i%4+1,buddy:i%2?0:i%5+1,aura:i%2?i%4+1:0
}));

// Nunca se reordenan índices ya publicados. Un retrato sin detalle facial
// conserva el formato original. Con detalle se añade un solo dígito en base 36.
export const primerosNuevos = {style:14, eye:9, mouth:9, hat:13, lens:9, print:14, detail:1, bg:8};
export const limits = {
  pet: 2,
  style: primerosNuevos.style + pelo.length,
  skin: palettes.skin.length,
  fur: palettes.fur.length,
  dye: palettes.dye.length,
  eye: primerosNuevos.eye + ojos.length,
  mouth: primerosNuevos.mouth + bocas.length,
  hat: primerosNuevos.hat + extras.length,
  lens: primerosNuevos.lens + lentes.length,
  shirt: colors.length,
  bg: colors.length,
  print: primerosNuevos.print + estampas.length,
  detail: primerosNuevos.detail + rasgos.length
};
const anteriores = Object.keys(limits);
const originales = anteriores.slice(0,-1);
for (const [k,lista] of Object.entries(estilos)) limits[k]=lista.length;
const campos = Object.keys(limits);
const adicionales = Object.keys(estilos);
export const peinados = {
  Hombre: [0,2,5,6,8,9,10,14,16,18,20,22,24],
  Mujer: [1,3,4,7,11,12,13,15,17,19,21,23,25],
};
export const estiloActual = estilo => peinados.Mujer.includes(estilo) ? "Mujer" : "Hombre";
export const estilosDisponibles = o => o.pet
  ? Array.from({length:primerosNuevos.style+animales.length},(_,i)=>i) : peinados[estiloActual(o.style)];
export function alAzar(o,random=Math.random) {
  const cortes=estilosDisponibles(o);
  const pieza = k => {
    if(k==="pet" || k==="mood" || k==="entry") return o[k];
    if((k==="suit" && random()<.86) || (["buddy","aura"].includes(k) && random()<.5)) return 0;
    if(k==="style") return cortes[Math.floor(random()*cortes.length)];
    // Dejar a veces el rostro despejado para lucir el corte y la expresión.
    if(["detail","hat","lens"].includes(k) && random()<.45) return 0;
    return Math.floor(random()*limits[k]);
  };
  return Object.fromEntries(campos.map(k=>[k,pieza(k)]));
}
// Solo se escribe el sufijo si hay una pieza de estilo. Los tres formatos
// conservan los primeros doce índices y caben en el mismo campo de la sala.
const formatos = {retrato1:originales,retrato2:anteriores,retrato3:campos};
export function encode(o) {
  const cuerpo=adicionales.some(k=>o[k])?"retrato3":o.detail?"retrato2":"retrato1";
  return {cuerpo,color:formatos[cuerpo].map(k=>(o[k]??0).toString(36)).join("")};
}
export function formatoValido(sel) {
  return typeof sel?.cuerpo==="string" && Object.hasOwn(formatos,sel.cuerpo) &&
    typeof sel.color==="string" && sel.color.length===formatos[sel.cuerpo].length;
}
export function decode(sel) {
  if(!formatoValido(sel) || !/^[0-9a-z]+$/.test(sel.color)) return null;
  const o = {detail:0,...baseEstilo};
  for (let i=0; i<sel.color.length; i++) {
    const k=campos[i], v=parseInt(sel.color[i],36);
    if (v>=limits[k]) return null;
    o[k]=v;
  }
  if(sel.cuerpo==="retrato2" && !o.detail)return null;
  if(sel.cuerpo==="retrato3" && !adicionales.some(k=>o[k]))return null;
  return o;
}
// Las piezas fijas se construyen una vez, también al recorrer las miniaturas.
const oro = forma => '<g stroke="#ffdf55">'+forma+"</g>";
const dot = oval(42, 62, 4.7, 7.2, ink) + oval(43, 59, 1.6, 2, "white"),
    wink = path("M36 63Q42 55 48 63", "none", 3.6);
const miradas = [
    pair(dot),
    dot + path("M72 63Q78 55 84 63", "none", 3.6),
    pair(wink),
    pair(path("M36 60H48", "none", 3.8) + oval(43, 63, 4, 4, ink)),
    pair(oval(42, 62, 7, 8, "white", 2) + oval(44, 63, 4, 5, ink)),
    pair(path("M42 69Q24 55 42 57Q59 51 42 69Z", "#fb4964", 2)),
    pair(path("M42 53L45 59L52 59L47 64L49 71L42 67L35 71L37 64L32 59L39 59Z","#ffd33f",2)),
    pair(path("M36 57L47 62L36 67","none",3.5)),
    pair(oval(42,62,6,7,ink)+oval(40,59,2.5,2.5,"white")+oval(44,65,1.4,1.4,"white")),
  ];
const gorras = [
    "",
    path("M35 34L60 7L85 34Z", "#ffca36") +
      path("M49 20H71L66 15H54ZM40 30H80L75 25H45Z", "#ff679c", 0) +
      path("M34 34H86", "none", 4) +
      oval(60, 8, 4.7, 4.7, "#ffca36", 2.5),
    path("M38 35L32 13L51 23L60 7L70 23L88 13L82 35Z", "#ffcb35") +
      oval(60, 27, 4, 4, "#ff647e"),
    path("M21 41Q21 10 61 10Q94 10 99 41Z", "#f95e45") +
      path("M17 40Q65 29 104 40Q114 51 77 46H17Z", "#ff8062") +
      path("M54 29L61 17L68 29Z", "white", 0),
    pair(path("M60 25Q23 0 33 39Q43 44 60 25Z", "#ff5884")) +
      oval(60, 25, 8, 8, "#ffb4cc", 2.6),
    path("M21 63C3 1 117 1 99 63", "none", 6) +
      pair(oval(19, 62, 9, 17, "#6455de", 3) + oval(17, 62, 4, 10, "#a4a4ff")),
    path("M23 37Q28 11 60 12Q93 11 97 37Z","#24caba")+path("M20 34H100L106 45H14Z","#62edd9")+oval(60,11,8,8,"#ffda55",2),
    pair(path("M28 38L20 17Q41 20 39 34Z","#fe6964")+oval(25,35,6,6,"#ffcd33",2)),
    path("M18 40Q16 13 60 16Q90 11 99 35L72 42Z","#c392ff")+path("M58 16L62 9","none",5)+oval(78,29,5,5,"white"),
    path("M34 34L30 9H90L86 34Z",ink)+path("M32 25H88V33H32Z","#fe6060",0)+path("M21 34H99","none",7),
    path("M21 39Q58 25 99 39L99 48Q60 36 21 48Z","#fd5856")+oval(60,38,7,7,"white",2),
    oval(60,13,33,8,"none",7)+oro(oval(60,13,33,8,"none",3.5)),
    path("M17 42L14 29L24 26L21 12L39 15L45 30H75L81 15L99 12L96 26L106 29L103 42Z","#65c7ff")+path("M26 31L31 22L36 32M84 32L89 22L94 31","#ffadd0",2),
  ];
const estampados = [
    "",
    path("M32 103H88L92 107H28ZM40 114H80L70 118H50Z", "white", 0),
    path(
      "M60 99L64 106L73 106L66 112L68 120L60 115L52 120L54 112L47 106L56 106Z",
      "#ffdc45",
      2,
    ),
    path("M57 99H69L62 108H69L52 121L56 111H50Z", "white", 2),
    path("M30 104L41 96L60 108L79 96L90 104L60 120Z", "white", 1.5),
    path("M34 101Q60 135 86 101L81 96Q60 121 39 96Z", ink, 1) +
      pair(path("M47 108L46 118", "white", 3)),
    path("M60 118Q37 100 52 100Q58 99 60 105Q67 94 73 104Q74 109 60 118Z","#ff5269",2),
    path("M33 103H87L91 109H29Z",ink,0)+path("M39 111H81L74 116H46Z","#fff",0),
    oval(60,109,9,9,"#ffca37",2)+pair(oval(57,107,1,2,ink))+path("M55 111Q60 116 65 111","none",1.8),
    path("M30 105L44 96L79 119L65 122Z","#ff4058",1.5)+path("M42 98L74 119","white",2),
    oval(60,110,8,8,"#a88cff",2)+oro(path("M51 108Q37 121 61 113Q84 105 69 106","none",3)),
    path("M47 100H73V117H66V112H54V117H47Z","#51e0b7",2)+pair(oval(55,106,2,2,ink)),
    path("M60 98L72 109L60 121L48 109Z","#5de0ff",2)+path("M52 109L60 102L63 109Z","white",0),
    oval(60,110,10,10,"white",2)+path("M60 104L66 108L64 115H56L54 108Z",ink,0)+path("M60 100V105M51 107L55 109M65 109L69 107M56 114L54 119M64 114L66 119","none",1.5),
  ];

function estampado(i) {
  return estampados[i] ?? estampas[i-primerosNuevos.print][1]();
}
export function polo(o) {
  return '<svg aria-hidden="true" viewBox="12 81 96 64" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round">'+
    path("M46 85Q60 98 74 85L88 91L105 107L90 119L84 112V142H36V112L30 119L15 107L32 91Z", colors[o.shirt],3.4)+
    path("M43 87Q60 105 77 87M37 135H83M20 102L34 113M86 113L100 102","none",2)+
    '<g transform="translate(1 7) scale(.98 .98)">'+estampado(o.print)+'</g></svg>';
}

export function portrait(o, piezas = false) {
  const { pet, style: s, eye, mouth, hat, lens } = o,
    f = pet ? palettes.fur[o.fur] : palettes.skin[o.skin],
    h = palettes.dye[o.dye];
  let behind = "",
    front = "";
  const traje=disfraces[o.suit]?.();
  if(traje) behind=traje[1];
  else if (s >= primerosNuevos.style) {
    const [fondo,rasgosEstilo] = (pet ? animales : pelo)[s-primerosNuevos.style][1](pet ? f : h,hat);
    behind = fondo + (pet ? "" : pair(oval(22,63,8,10,f,3)));
    front = rasgosEstilo;
  } else if (pet) {
    behind = pair(
      [
        path("M16 56 Q8 36 12 19 Q33 23 43 40Z", f) +
          path("M19 46L18 29L34 38Z", "#ffafa5", 0),
        oval(28, 34, 11, 28, f, 3) + oval(28, 34, 5, 21, "#ffb5bb"),
        oval(26, 37, 16, 16, f, 3) + oval(26, 37, 9, 9, "#723c34"),
        path("M17 39Q0 49 11 76Q20 87 36 45Z", "#8f5036"),
        oval(27, 37, 16, 16, ink),
        oval(22, 49, 17, 19, f, 3) + oval(20, 49, 10, 12, "#ffcccf"),
        path("M25 52Q4 24 23 21Q39 20 43 48Z",f)+path("M19 26L33 26Q20 9 19 26",ink),
        oval(37,32,15,16,f,3),
        path("M19 57L9 19L43 41Z",f)+path("M18 41L14 26L31 38Z","#fff0d7",0),
        // Venado, ajolote, león, vaquita y murciélago.
        path("M40 37Q19 36 20 12M21 24L10 17M26 30L33 13","#0000",6)+path("M34 46Q9 49 10 31Q29 29 34 46Z",f),
        path("M28 71Q-1 77 20 59Q-8 45 21 46Q2 14 31 37Z","#ff7fa6"),
        path("M60 14Q43 1 35 18Q12 12 15 35Q-3 44 11 61Q1 78 22 86Q28 104 48 94L60 98","#cd6537"),
        path("M40 37Q12 43 19 15Q23 27 43 23Z","#ffdb75")+path("M34 44Q17 25 6 43Q16 59 34 44Z",ink),
        path("M26 72Q7 53 10 7Q43 18 42 39Z",f)+path("M25 49L16 19L36 37Z","#fc99ba",0),
      ][s],
    );
    front =
      pair(oval(46, 80, 26, 13, "#fff0d7")) + oval(60, 84, 28, 11, "#fff0d7");
    if (s === 9) front+=pair(oval(35,48,3,3,"white")+oval(42,43,2,2,"white"));
    if (s === 10) front=pair(oval(34,71,8,4,"#fc86a1"));
    if (s === 11) front+=pair(path("M42 75L25 72M42 79L24 80","none",1.6));
    if (s === 12) front=path("M24 49Q27 30 48 29Q55 53 24 49",ink,0)+oval(60,80,25,14,"#ffb2bc");
    if (s === 13) front+=pair(path("M38 74L45 74L42 82Z","white",1.4));
    if (s === 6) front += pair(oval(30,69,8,7,"#ff7456"));
    if (s === 7) front = oval(60,78,28,14,"#d6ef94") + pair(oval(55,69,1.6,2,ink));
    if (s === 8) front += pair(path("M29 53Q45 42 56 60L54 68Q35 80 26 63Z","#665570",0));
    if (s === 4) front += pair(oval(41, 61, 14, 15, "#59465a"));
    if (s === 0)
      front += pair(path("M24 61l8 3-9 1M25 69l7 1-5 3", "#bd561b", 0));
  } else {
    behind = pair(oval(22, 63, 8, 10, f, 3));
    if ([1, 3, 4, 7].includes(s))
      behind =
        path("M18 91Q8 21 57 19Q111 15 102 91Q89 107 18 91Z", h) + behind;
    if (s === 4) behind += pair(oval(28, 28, 15, 15, h, 3));
    if(s===11) behind+=pair(oval(21,66,14,30,h,3)+oval(21,44,9,5,"#ff84b1",2));
    if(s===12) behind+=pair(path("M43 23Q10 25 14 81L9 92Q32 102 41 87Z",h));
    if(s===13) behind+=oval(60,19,20,15,h,3)+oval(60,27,23,5,"#31d3ca",2);
    front =
      path(
        [
          "M20 59Q9 30 34 25L29 18Q44 22 53 16Q88 3 97 39L101 38L96 61L84 40Q66 52 44 45L52 36L29 45Z",
          "M19 61Q7 17 57 16Q104 12 100 65Q80 55 72 32Q56 52 30 47L22 64Z",
          "M20 55Q7 52 14 36Q9 20 30 22Q32 8 48 15Q61 2 74 15Q94 9 96 27Q111 33 98 54L88 44Q75 50 66 41Q54 51 42 42Q33 49 26 44Z",
          "M18 62Q9 18 59 16Q110 16 101 61L88 46H60L54 32L51 46H30Z",
          "M19 60Q10 17 59 18Q106 13 100 60Q70 49 60 31Q45 51 22 57Z",
          "M20 54Q12 13 60 17Q107 19 99 57Q95 30 61 31Q29 28 20 54Z",
          "M19 58Q10 29 28 25L22 12L47 21L61 7L70 20L92 13L91 29Q108 33 99 59L84 43L73 48L60 37L39 48L32 42Z",
          "M18 65Q8 19 60 14Q111 21 102 66Q78 48 61 30Q45 49 18 65Z",
          "M18 57Q8 35 22 25Q17 13 37 18Q43 3 60 16Q75 3 84 17Q103 11 99 33Q110 45 99 58L87 46Q78 52 68 43Q57 53 49 43Q34 54 30 46Z",
          "M19 56Q9 28 34 22Q69 24 88 6Q111 28 91 41L96 58L81 40Q47 55 34 38Z",
          "M19 57Q11 21 45 24L55 7L64 18L77 6L76 23Q108 26 100 59L87 40H33Z",
          "M20 63Q5 14 60 18Q114 13 100 63L88 41Q65 50 60 30Q52 49 32 41Z",
          "M21 71Q5 13 61 15Q114 20 98 74L87 43Q75 41 65 30Q49 52 28 50Z",
          "M22 56Q12 20 59 18Q107 18 99 55Q73 47 53 29Q42 49 22 56Z",
        ][s],
        h,
      ) + path("M32 30Q37 25 46 25", "none", 0);
  }
  const eyes = miradas[eye] ?? ojos[eye-primerosNuevos.eye][1]();
  const lip = mouth >= primerosNuevos.mouth ? bocas[mouth-primerosNuevos.mouth][1]() : path(
    [
      "M52 79Q60 89 68 79",
      "M50 77H70Q62 97 50 77Z",
      "M50 79Q56 85 60 78Q65 85 70 79",
      "M53 81Q63 84 69 77",
      "M56 81a4 5 0 1 0 8 0a4 5 0 1 0-8 0",
      "M52 81H68",
      "M50 79Q61 75 70 79Q60 100 50 79Z",
      "M52 79Q61 85 68 79L66 87Q58 95 56 81Z",
      "M52 84Q59 75 68 84",
    ][mouth],
    mouth === 1 ? "white" : [4,6,7].includes(mouth) ? "#fa7996" : "none",
    2.9,
  );
  if (!traje && pet && s === 3)
    front += pair(path("M23 39Q3 45 12 76Q20 87 29 45Z", "#955537"));
  if (!traje && pet && s === 5) front += oval(60, 69, 7, 8, ink);
  let glasses = lens >= primerosNuevos.lens ? lentes[lens-primerosNuevos.lens][1]() : lens
    ? pair(
        lens === 1
          ? oval(41, 62, 14, 14, "#fff2", 2.7)
          : path(
              "M26 54H55L52 67Q39 81 28 66Z",
              lens === 2 ? "#28223b" : "#ff79896b",
            ) + (lens === 2 ? path("M33 64L39 58M40 66L48 58", "#fff", 0) : ""),
      ) + path("M55 60Q60 57 65 60")
    : "";
  if (lens === 4) glasses = pair(path("M23 50L54 56Q55 81 33 71Z","#b99af6bb"))+path("M54 58H66");
  if (lens === 5) glasses = path("M23 54H97L91 70H70L60 62L50 70H29Z","#234569")+pair(path("M32 65L41 56M42 65L51 56","#65fff2",0));
  if(lens===6) glasses=pair(path("M42 73C7 54 36 44 42 56C51 42 72 57 42 73Z","#ff6592bb"))+path("M56 60H64");
  if(lens===7) glasses=pair(path("M24 54L55 51L53 68L31 69Z","#47e3d977")+path("M32 62L37 56","white",2))+path("M55 57H65");
  if(lens===8) glasses=oval(77,62,14,14,"#ffe46755",3)+path("M90 66Q98 82 85 90","none",2);
  const cap = traje?.[2] ?? gorras[hat] ?? extras[hat-primerosNuevos.hat][1]();
  const design = traje?.[3] ?? estampado(o.print);
  const tela = traje?.[0] ?? colors[o.shirt];
  const detalle = o.detail ? rasgos[o.detail-1][1](pet ? ink : h) : "";
  const head =
    path("M20 62C20 14 100 14 100 62C100 109 20 109 20 62Z", f, 3.3) +
    front +
    pair(oval(33, 72, 6, 3, "#f968786e")) +
    '<g class="ojitos">' + eyes + "</g>" +
    (pet && [5,15,17,18,21,22,23].includes(s)
      ? ""
      : pet
        ? path("M56 71Q60 69 64 71L60 74Z", ink)
        : path("M59 68l-2 3h4", "none", 2)) +
    '<g class="gesto">' + lip + "</g>" +
    detalle +
    glasses +
    (cap ? '<g class="tocado">'+cap+"</g>" : "");
  if (piezas) return {head:behind+head,design,tela};
  return (
    '<svg style="clip-path:circle(50%)" viewBox="0 0 120 120" stroke="' +
    ink +
    '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"> <circle cx="60" cy="60" r="59" fill="' +
    colors[o.bg] +
    '" stroke-width="2"/>' +
    behind +
    path("M26 108Q32 90 60 90Q88 90 94 108Q60 131 26 108Z", tela) +
    design +
    path("M40 96Q60 110 80 96", "none", 2) +
    head +
    "</svg>"
  );
}
