// Piezas originales del vestidor. Cada ficha guarda su nombre y solo dibuja
// las capas que se necesitan. Los colores se eligen de las paletas locales.
export const ink = "#281c36";
export const path = (d, c="none", sw=2.6) =>
  '<path d="'+d+'" fill="'+c+'" stroke-width="'+sw+'"/>';
export const oval = (x,y,r,t,c,sw=0) =>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+t+'" fill="'+c+'" stroke-width="'+sw+'"/>';
export const pair = el => el+'<g transform="translate(120 0) scale(-1 1)">'+el+'</g>';
const p=path, o=oval, dos=pair, crema="#fff2ce", sol="#ffcb32", rosa="#ff7394", rojo="#ff594c", aqua="#36decd";
const brillo=d=>'<g stroke="white">'+p(d,"none",2)+'</g>';
const sombra=d=>p(d,"#18153044",0);
const mechon=d=>p(d,"#fff5",0);
const rulo=(x,y,r,h)=>o(x,y,r,r,h,2.6);
const trenza=h=>dos(rulo(22,64,11,h)+rulo(21,77,9,h)+rulo(24,88,7,h)+
  p("M20 93L17 102Q27 104 29 93Z",h,2)+o(24,93,6,3,rosa,1.8));

// Pelo detrás de la cabeza y flequillo. Alternan los dos grupos de cortes.
export const pelo = [
  ["Degradado",h=>["",p("M20 59Q9 41 23 31Q17 22 30 18Q52 10 88 18Q104 23 96 34Q108 45 100 59L91 41Q78 46 67 38Q44 45 31 40L24 57Z",h)+
    sombra("M21 34Q54 42 98 32L96 40L26 42Z")+brillo("M21 43L27 40M20 48L26 45")]],
  ["Trenzas",h=>[trenza(h),p("M20 55Q8 22 43 16Q54 13 60 19Q78 8 97 30Q105 41 99 56Q69 49 60 32Q50 49 20 55Z",h)+
    dos(p("M58 22Q53 36 34 39","none",2))]],
  ["Raya cortina",h=>["",p("M20 61Q4 30 28 18Q45 8 60 21Q80 8 97 22Q111 35 99 62L89 45L79 52Q64 47 60 28Q57 48 32 51L36 42Z",h)+
    dos(mechon("M25 34Q28 16 50 21Q34 23 25 34Z"))]],
  ["Bob con ganchos",h=>[p("M14 86L16 42Q23 12 62 16Q112 17 106 85L89 94H29Z",h),
    p("M18 62Q10 28 43 18Q72 9 95 30L101 63L82 40L64 48L68 39L29 52Z",h)+p("M79 32L91 41M75 36L87 45",sol,4)+brillo("M79 32L91 41M75 36L87 45")]],
  ["Rulos altos",h=>["",p("M20 58Q7 49 17 35Q9 20 29 19Q33 5 48 12Q59 -1 73 12Q88 6 93 22Q111 24 103 39Q110 50 100 58L92 44Q78 54 69 43Q56 53 48 44Q28 54 27 43Z",h)+
    p("M26 30q-1 -11 12 -9M46 36q11 1 10 -10M67 20q12 -4 12 8M85 37q9 2 8 -6","none",2)]],
  ["Cola de lado",h=>[p("M84 31C116 5 117 57 108 72L114 79Q91 93 86 71Z",h)+o(90,28,9,9,sol,2.5),
    p("M20 63Q10 9 71 17Q101 17 99 58L89 43Q64 51 45 37L53 47L27 47Z",h)+mechon("M34 32Q42 18 68 21L52 25Z")]],
  ["Rapado con línea",h=>["",p("M21 56Q16 16 60 16Q102 16 100 56L87 40L62 36L35 40Z",h)+
    brillo("M29 33Q38 24 50 24")+sombra("M20 40L33 41L22 54ZM100 40L87 41L99 54Z")]],
  ["Ondas largas",h=>[dos(p("M51 23Q16 10 14 51C3 64 17 75 7 86Q14 99 32 88Q17 97 34 101L50 91Z",h)+p("M19 65Q29 79 14 86","none",1.8)),
    p("M18 65C6 15 49 8 60 21Q96 2 102 48L98 66L89 45Q65 47 60 30Q54 50 33 43L22 64Z",h)+dos(mechon("M29 37Q33 21 48 22Z"))]],
  ["Trenzado",h=>["",p("M19 57Q14 20 59 17Q106 20 101 57L89 40Q71 37 60 43Q47 37 31 40Z",h)+
    dos(p("M32 39Q34 21 48 19M44 39Q46 20 55 18M54 40L59 18","none",2.4))+dos(o(37,32,3,4,sol,1.5))]],
  ["Afro con cinta",h=>[dos(p("M61 17Q49 0 34 14Q14 8 17 29Q3 28 10 51Q-2 69 17 76Q8 95 40 91L60 67Z",h)),
    p("M20 59Q2 27 25 24Q21 8 43 14Q53 -1 68 13Q83 4 91 22Q112 20 101 56Q92 51 85 42H33Z",h)+
    p("M19 46Q60 24 101 46L98 55Q60 35 22 55Z",aqua,2)+o(89,44,5,5,sol,1.8)]],
  ["Puntas al viento",h=>["",p("M20 58L9 42L19 41L8 28L29 32L19 13L47 21L53 6L63 19L82 9L80 22L106 16L99 34L111 30L100 58L84 42L76 50L61 38L49 51L42 41L29 46Z",h)+
    mechon("M32 23L55 30L45 32ZM66 30L78 18L73 30Z")]],
  ["Fleco y moños",h=>[dos(o(27,27,19,18,h,3)+p("M14 26Q15 15 29 15","none",2)+o(34,37,12,5,rojo,2)),
    p("M18 66Q11 20 59 22Q112 19 102 66L91 49L78 46L72 33L72 47H49L47 36L40 47L28 49Z",h)+mechon("M33 37Q45 24 68 27L49 31Z")]]
];

// Orejas o silueta, luego manchas y hocico sobre la cara.
const hocico=()=>o(60,79,24,14,crema);
const orejas=f=>dos(o(28,34,14,14,f,3)+o(28,34,8,8,"#ffb195"));
const rayas=()=>dos(p("M23 51L35 55L22 57ZM22 62L33 66L23 68Z",ink,0));
const pico=()=>p("M50 70Q60 63 70 70L60 76Z",sol,1.9);
export const animales = [
  ["Alpaca",f=>[dos(p("M29 45Q9 21 27 7Q43 15 43 38Z",f)+o(28,26,4,11,rosa)),
    hocico()+p("M23 44Q13 30 32 28Q34 11 51 19Q62 8 73 21Q94 15 93 33Q109 42 87 48Q74 41 65 49Q53 41 44 48Q35 40 23 44Z",f)]],
  ["Capibara",(f,hat)=>[dos(o(30,29,10,12,f,3)+o(31,30,6,7,"#8f593e")),
    o(60,77,25,15,"#d39b6e")+o(60,71,9,4,ink)+p("M60 73V78","none",1.8)+
    (hat && hat!==17 ? "" : o(60,26,13,11,"#ff8a23",2.6)+p("M60 17Q65 5 76 12Q73 19 60 17Z","#6ec751",1.9))]],
  ["Zorro andino",f=>[dos(p("M17 58L12 11L48 32Z",f)+p("M21 42L18 22L36 36Z",ink,0)),
    dos(p("M60 72Q32 67 26 49L15 68L23 68L19 76Q32 96 60 94Z",crema,0)+p("M22 56L15 68L23 68L19 76Q32 96 60 94","none",3))+o(60,71,6,4,ink)]],
  ["Pingüino",f=>[dos(p("M23 63Q3 71 15 87Q27 83 33 69Z",ink)),
    p("M60 49C20 12 10 90 60 93C110 90 100 12 60 49Z",crema,0)+pico()]],
  ["Chanchito",f=>[dos(p("M43 36Q14 5 8 42L19 51Q23 33 43 36Z",f)),
    o(60,70,12,6,"#ff8e9c",2)+dos(o(55,70,2,2.6,ink))]],
  ["Tigre",f=>[orejas(f),hocico()+rayas()+p("M43 32L49 46L51 30M55 28L60 48L65 28M69 30L71 46L77 32",ink,0)]],
  ["Tiburón",f=>[p("M42 35L52 5Q79 15 77 37Z",f)+dos(p("M27 54L4 73L26 71Z",f)),
    p("M22 72Q60 59 98 72Q92 92 60 94Q29 94 22 72Z",crema,0)+dos(p("M26 58L30 62M25 63L29 67M26 69L31 73","none",1.8))+dos(p("M44 75L50 75L47 82Z","white",1.8))]],
  ["Pollito",f=>[p("M45 35Q20 4 54 19Q57 -2 67 18Q91 9 75 32Z",f),
    dos(o(32,72,8,5,"#ff9261"))+pico()]],
  ["Búho",f=>[dos(p("M24 49L18 16L51 34Z",f)),dos(o(42,60,18,17,crema)+p("M23 42Q47 38 58 55L43 48Z",ink,0))+pico()]],
  ["Dragón",f=>[dos(p("M38 39L12 40L20 55L8 63L26 76Z",f)+p("M47 31Q22 33 27 8L39 20Z",sol)),
    p("M51 32L60 20L69 32L60 43Z",sol,2)+o(60,80,24,12,"#d6ed9f")+dos(o(53,71,2,2,ink))]],
  ["Panda rojo",f=>[dos(p("M18 46Q9 6 31 19L49 33Z",crema)+o(27,32,7,6,ink)),
    hocico()+dos(p("M24 64L37 73L33 82L21 71ZM28 51Q41 35 50 49Q35 45 28 51Z",crema,0))]],
  ["Unicornio",f=>[dos(p("M21 50Q12 17 26 16Q37 18 44 42Z",f)+o(27,34,4,8,rosa)),
    hocico()+p("M21 52Q26 15 71 26L85 42L57 37L61 44Q45 42 21 52Z","#c493ff")+
    p("M50 35L60 4L70 35Z",sol)+p("M54 23L63 16M52 31L66 23","none",1.8)]]
];

const pupila=(x,y)=>o(x,y,4,5,ink)+o(x-1,y-2,1.5,1.6,"white");
const chispa=(x,y,r,c)=>p(`M${x} ${y-r}l${r*.33} ${r*.67} ${r*.67} ${r*.33} ${-r*.67} ${r*.33} ${-r*.33} ${r*.67} ${-r*.33} ${-r*.67} ${-r*.67} ${-r*.33} ${r*.67} ${-r*.33}Z`,c,1.5);
export const ojos = [
  ["De reojo",()=>dos(o(42,62,8,7,"white",2.2))+pupila(38,62)+pupila(74,62)],
  ["Soñadores",()=>dos(p("M33 60Q42 71 51 60M36 64L33 67M40 66L39 69","none",2.7))],
  ["Chispitas",()=>dos(o(42,62,8,9,ink)+chispa(42,62,7,sol))],
  ["Traviesos",()=>dos(p("M34 54L48 58","none",3.4)+pupila(43,64))],
  ["Espiral",()=>dos(p("M42 62q0 -3 3 -2q4 3 -2 6q-9 2 -8 -6q3 -10 12 -4q6 4 2 11","none",2.6))],
  ["Pestañas",()=>dos(o(42,62,5.8,7.6,ink)+o(43,59,2,2,"white")+p("M38 59L33 55M41 56L40 52","none",2.7))],
  ["Pixel",()=>dos(p("M35 55H49V69H35Z",ink,0)+p("M38 57H43V62H38Z","white",0))],
  ["Me derrito",()=>dos(p("M33 63Q42 52 51 63","none",3.6)+p("M33 64Q24 68 30 72Q37 74 33 64Z","#77dcff",1.5))],
];
export const bocas = [
  ["Dientes",()=>p("M47 77H73C71 93 49 93 47 77Z","white")+p("M50 82H70M60 78V82","none",1.4)],
  ["Besito",()=>p("M56 76Q71 77 61 81Q70 85 56 86","none",3.2)],
  ["Vampiro",()=>p("M47 78Q60 81 73 78Q59 101 47 78Z",ink,1)+dos(p("M50 78H58L55 86Z","white",1.2))],
  ["Carcajada",()=>p("M48 78Q60 74 72 78Q62 100 48 78Z",ink)+p("M54 84Q60 80 67 84Q62 91 54 84Z",rosa,0)],
  ["Nervios",()=>p("M48 81L53 78L58 83L63 78L68 83L72 80","none",3)],
  ["Chicle",()=>o(59,80,4,4,ink)+o(69,81,11,11,"#ff96be",2.3)+brillo("M64 76Q67 73 70 74")],
  ["Sonrisa de lado",()=>p("M49 80Q59 91 72 76Q71 94 49 80Z","white",2.3)],
  ["Cierre",()=>p("M46 81H74M52 78V84M60 78V84M68 78V84","none",2.6)+o(75,85,2.7,4,sol,1.8)]
];
// Los rasgos se dibujan aparte para que una reacción cambie solo ojos y boca.
export const rasgos = [
  ["Pecas",()=>dos(o(35,73,1.6,1.6,ink)+o(40,76,1.5,1.5,ink)+o(45,72,1.4,1.4,ink))],
  ["Curita",()=>p("M28 75L42 68L46 75L32 82Z","#ffc485",2)+p("M32 73L39 70L43 76L36 79Z",crema,0)],
  ["Chapitas",()=>dos(o(34,73,9,5,"#ff5788ba")+brillo("M31 72L29 74M36 72L34 74"))],
  ["Constelación",()=>chispa(84,74,7,sol)+chispa(75,71,4,crema)+o(81,81,1.6,1.6,"white")],
  ["Aliento peruano",()=>dos(p("M27 70H44V77H27Z",rojo,1.5)+p("M33 70H38V77H33Z","white",0))],
  ["Relámpago",()=>p("M32 68L43 68L38 74H43L30 85L33 77H28Z",sol,1.7)],
  ["Barba",h=>p("M21 65L32 75Q37 79 46 77Q45 90 60 90Q76 90 74 77Q85 79 99 65Q97 86 75 94L60 99L44 94Q23 86 21 65Z",h,2.2)+sombra("M34 81L59 94L84 81L74 92L60 97L46 92Z")],
  ["Bigote",h=>dos(p("M60 75Q56 69 49 75Q43 79 39 74Q40 85 60 77Z",h,2))],
  ["Corazoncitos",()=>dos(p("M34 80Q19 68 30 69L34 72Q44 63 41 74Z",rosa,1.8))],
  ["Argollas",()=>dos(o(23,76,4.6,7,sol,2)+o(23,76,1.8,4,ink))],
  ["Pintura de guerra",()=>dos(p("M27 69L43 72L43 76L27 73ZM30 76L40 78L40 81L30 79Z",ink,0))],
  ["Mariposa",()=>p("M82 74Q71 62 73 74L78 76Q74 84 83 78Q92 81 88 74Q97 63 82 74Z","#bf94ff",1.7)+o(82,75,1.6,3,ink)]
];
const puente=p("M55 60Q60 57 65 60");
export const lentes = [
  ["Aviador",()=>dos(p("M25 55Q30 50 55 54Q57 67 39 73Q26 75 25 55Z","#252141",3)+brillo("M32 63L39 56M38 64L45 57"))+puente+p("M51 54H69","none",2)],
  ["Hexágonos",()=>dos(p("M26 61L33 50H49L56 61L49 73H33Z","#83cfff66",2.7))+puente],
  ["3D",()=>p("M22 51H98V70H67L60 63L53 70H22Z","white")+p("M26 55H54L51 66H26Z","#ff2348c9",0)+p("M66 55H94V66H69Z","#19ceffc9",0)],
  ["Fuego",()=>dos(p("M25 52L35 57L33 48L45 56L48 50Q67 72 41 73Q28 72 25 52Z",rojo)+p("M35 62L40 65L42 57Q54 70 42 71Z",sol,0))+puente],
  ["Media luna",()=>dos(p("M26 63H55Q52 85 29 72Z","#ffe39099",2.4))+p("M54 65H66")],
  ["Visor polar",()=>p("M21 53Q60 46 99 53L95 70Q74 77 66 66H54Q46 77 25 70Z","#523794",3)+p("M27 56L92 55L91 60L29 62Z","#5ff7ef",0)+brillo("M33 67L44 54M43 67L54 54")],
  ["Estrellas",()=>dos(p("M41 46L47 56L59 57L50 65L52 76L41 70L31 76L32 65L23 57L36 56Z","#ffcf49c9",2.4))+puente],
  ["Montura gruesa",()=>dos(p("M25 51H55L53 69Q42 77 29 69Z","#ffffff22",4.5))+puente]
];
export const extras = [
  ["Chullo",()=>p("M16 62Q14 15 60 11Q105 13 104 62L91 54L86 40H34L29 54Z",rojo)+
    p("M19 36Q60 28 101 36L99 45Q60 37 21 45Z",aqua,2)+p("M25 31L36 21L48 30L60 19L72 30L84 21L95 31",sol,2)+o(60,11,9,8,sol,2.5)+dos(p("M18 55L15 73","none",4)+o(15,76,6,7,aqua,2))],
  ["Sombrero de sol",()=>p("M31 34Q30 7 60 13Q89 7 89 34Z","#ffdb85")+p("M31 25H89V34H31Z",rojo,2)+o(60,37,51,7,"#ffe79a",2.6)+p("M20 37H35M80 38H91","none",1.7)],
  ["Ranita",()=>p("M20 43Q24 13 60 14Q96 13 100 43Z","#92dc51")+dos(o(40,20,11,11,"#92dc51",2.6)+o(40,20,6,6,"white")+o(40,19,3.5,4,ink))+p("M54 30Q60 37 66 30","none",2.5)+p("M17 38H103L108 46H12Z","#79c354")],
  ["Gorra al revés",()=>p("M24 34L5 42L22 46H45Z",ink)+p("M19 42Q21 12 60 13Q98 12 101 42L77 42Q61 20 43 42Z","#5967f3")+p("M41 37H79V44H41Z",sol,2)+p("M50 40H52M59 40H61M68 40H70","none",2)],
  ["Flor tropical",()=>[0,72,144,216,288].map(a=>'<g transform="rotate('+a+' 87 36)">'+o(87,26,7,10,"#ff6690",2)+'</g>').join("")+o(87,36,7,7,sol,2)],
  ["Diadema espacial",()=>dos(p("M34 36Q37 24 25 16","none",4)+o(25,16,8,8,aqua,2.6)+o(23,14,2,2,"white"))+p("M20 48Q60 12 100 48","none",4)],
  ["Patito",()=>p("M29 27Q40 35 55 26C50 6 79 4 81 21Q86 41 61 42Q37 44 29 27Z",sol)+o(72,20,2.6,3,ink)+p("M80 22L91 26L80 30Z","#ff873c",2)+p("M44 31Q55 24 64 32Q58 42 44 31Z","#ffe88a",1.7)],
  ["Sombrero vaquero",()=>p("M30 33L33 13Q36 8 60 18Q84 8 87 13L90 33Z","#ac6737")+p("M31 26H89V35H31Z",ink)+p("M10 27Q60 43 110 27Q104 48 60 43Q16 48 10 27Z","#db9352")+chispa(60,31,9,sol)],
  ["Chef",()=>p("M31 34C11 35 20 6 39 15Q59 -6 79 15C103 6 111 35 89 34L87 44H33Z","white")+p("M33 35H87M46 35L44 25M60 35V24M74 35L76 25","none",2)],
  ["Audífonos de gato",()=>p("M19 55V13L40 26Q60 17 80 26L101 13V55Q64 2 19 55Z","#aa8bff")+dos(p("M23 31L23 21L33 27Z",rosa,0)+o(17,60,10,17,"#aa8bff",2.6)+o(16,60,5,10,aqua))]
];

// El mismo estampado se usa en la ficha de polo, el busto y la figura animada.
export const estampas = [
  ["Gala",()=>p("M42 97L60 121L78 97Z","white",2)+p("M48 101L60 105L72 101V111L60 107L48 111Z",rojo,2)+o(60,106,3,3,ink)+o(60,113,1.6,1.6,ink)],
  ["Jardinera",()=>p("M37 100L44 98L48 108H72L76 98L83 101L79 115Q60 124 41 115Z","#4a86db",2)+dos(o(45,109,2.5,2.5,sol,1.3))+p("M52 111H68V115L60 118L52 115Z","#93def9",1.6)],
  ["Andino",()=>p("M33 103H87L90 111L82 114H38L30 111Z",ink,0)+dos(p("M33 109L41 103L49 109L41 115Z",aqua,1.5)+o(41,109,2,2,ink))+p("M48 109L60 99L72 109L60 119Z",sol,2)+p("M55 109L60 105L65 109L60 113Z",rojo,1.5)],
  ["La ola",()=>o(61,109,10,10,sol,1.8)+p("M35 107Q44 114 54 106Q67 97 78 108Q63 104 65 112L79 111Q54 127 35 107Z","#59cdff",2)+brillo("M46 111Q53 112 59 108")],
  ["Llamarada",()=>p("M53 118Q42 111 51 102L54 107L62 96L66 109L71 105Q76 117 64 120Z",rojo,2)+p("M54 116L60 105L67 117L60 119Z",sol,0)],
  ["Michito",()=>p("M48 110L49 99L55 104H65L71 99L72 110Q72 119 60 119Q48 119 48 110Z","#ffa638",2)+dos(o(54,110,1.6,2,ink)+p("M48 112L43 111M48 114L44 116","none",1.4))+p("M58 113L60 115L62 113","none",1.4)],
  ["Pizza",()=>p("M47 103Q60 97 73 103L60 120Z",sol,2)+p("M46 105Q60 99 74 105L75 101Q60 94 45 101Z","#ec9444",1.6)+o(56,107,2.4,2.4,rojo)+o(64,106,2.4,2.4,rojo)+o(60,113,2.4,2.4,rojo)],
  ["Calavera",()=>p("M53 114C40 111 51 97 60 99C72 97 79 111 67 114V119H53Z","white",2)+dos(o(55,108,3.2,3.6,ink)+p("M58 116V119","none",1.6))],
  ["Vida extra",()=>p("M46 103H51V99H57V103H63V99H69V103H74V110H69V114H65V118H55V114H51V110H46Z","#ff4866",2)+p("M50 105H55V108H50Z","white",0)],
  ["Palta",()=>p("M49 113C49 108 55 106 54 103C56 96 64 96 66 103C65 107 72 108 71 113C71 122 49 122 49 113Z","#b8eb5d",2)+o(60,112,5,5,"#a3562c",1.5)],
  ["OVNI",()=>p("M52 111L48 119H72L68 111Z",sol,1.7)+o(60,106,9,7,"#93efff",2)+o(60,110,16,4,"#ae92ff",2)+o(60,110,2,1.5,crema)+dos(o(51,110,2,1.5,crema))],
  ["Cordillera",()=>o(70,105,5,5,sol,1.7)+p("M39 111L54 99L64 109L69 105L81 112Q60 126 39 111Z","#35c9ae",2)+p("M47 106L54 99L61 106L54 104Z","white",0)],
  ["Melodía",()=>p("M53 115V103L68 100V111M53 107L68 104","none",3)+o(49,115,5,3.5,ink)+o(64,112,5,3.5,ink)+chispa(76,105,4,sol)],
  ["Ajedrez",()=>p("M34 103H86V114H34Z","white",1.5)+dos(p("M34 103H41V109H47V114H41V109H34ZM47 103H54V109H60V114H54V109H47Z",ink,0))]
];
