// Orden estable. Cero siempre conserva el aspecto de los perfiles anteriores.
export const actitudes = [
  ["Natural","Se apunta a todo","Saluda a la mesa",0],
  ["Dramático","Premio a la mejor escena","Se desmaya al perder",2],
  ["Sospechoso","Profesional en mentir","Mira de reojo",4],
  ["Chill","Siempre paga por Yape","Bosteza hasta en el podio",8],
  ["Payaso","Se ríe en el peor momento","Salta y saca la lengua",1],
  ["Enojón","Pide la revancha","Se cruza de brazos",3]
];
export const estilos = {
  mood: actitudes.map(a=>a[0]),
  entry:["Saludo","Caída del cielo","Nube de humo","A la carrera","Superhéroe"],
  buddy:["Sin mascota","Michi","Perrito","Pollito","Ajolote","Fantasmita"],
  aura:["Sin efecto","Fuego","Corazones","Electricidad","Confeti"],
  suit:["Sin disfraz","Dinosaurio","Astronauta","Fantasma","Pollo a la brasa"]
};
export const baseEstilo=Object.fromEntries(Object.keys(estilos).map(k=>[k,0]));
// Cada colección ofrece dos conjuntos. No toca cara, piel, peinado ni personalidad.
const conjunto=(nombre,hat,lens,shirt,print,bg,buddy,aura,suit=0)=>
  ({nombre,piezas:{hat,lens,shirt,print,bg,buddy,aura,suit}});
export const colecciones = [
  ["Perú",conjunto("En los Andes",13,0,11,16,15,3,4),conjunto("La hinchada",10,2,13,9,0,1,1)],
  ["Calle",conjunto("Skate",16,9,3,10,5,2,3),conjunto("Freestyle",5,2,14,28,8,1,1)],
  ["Elegante",conjunto("Gala",9,8,14,14,6,2,4),conjunto("Alfombra roja",17,4,11,14,2,1,2)],
  ["Gamer",conjunto("Última vida",22,5,14,29,15,4,3),conjunto("En órbita",0,0,13,10,3,5,4,2)],
  ["Terror",conjunto("Susto",0,0,13,0,6,5,3,3),conjunto("Diablillo",7,3,14,18,11,5,1)],
  ["Animales",conjunto("Jurásico",0,0,4,0,8,3,1,1),conjunto("Charquito",15,0,15,15,4,4,2)],
  ["Memes",conjunto("Con papitas",0,0,7,0,5,3,4,4),conjunto("Modo pato",19,2,5,30,1,3,2)]
];
export function fichaEstilo(o) {
  const [actitud,titulo,accion,gesto]=actitudes[o.mood];
  const insignias=[["corona",o.entry?"Entrada · "+estilos.entry[o.entry]:"Saludo de la casa"]];
  for(const [k,tipo] of [["suit","gema"],["buddy","gesto"],["aura","regalo"]])
    if(o[k])insignias.push([tipo,estilos[k][o[k]]]);
  return {actitud,titulo,accion,gesto,insignias};
}
