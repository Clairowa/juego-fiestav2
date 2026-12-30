// Contrato de contenido v8. No depende de DOM ni de Firebase.
export const CATEGORIAS = ["amigos", "pareja", "fiesta"];
export const INTENSIDADES = [1, 2];
export const TIPOS = {
  "paranoia":["question"], "el-sospechoso":["consigna"],
  "charadas":["mimica"],"dibuja-y-adivina":["dibujo"],"quien-soy":["identidad"],
  "el-impostor":["clave"],"bomba-de-palabras":["categoria"],
  "palabra-prohibida":["tabu"],"cuanto-me-conoces":["personal","consigna"],
  "quien-es-mas-probable": ["question"],
  "yo-nunca-nunca": ["statement"],
  "verdad-o-reto": ["truth", "dare"],
  "a-o-b": ["choice"]
};
export function validar(json, juego, ruta = "contenido") {
  if (!json || !Array.isArray(json.items)) return [ruta + ": falta la lista 'items'"];
  const fallos = [], vistos = new Set();
  if (!Number.isInteger(json.version) || json.version < 1) fallos.push(ruta + ": versión inválida");
  const tipoAdulto = ruta.endsWith("/verdades-adultos.json") ? "truth"
    : ruta.endsWith("/retos-adultos.json") ? "dare" : null;
  json.items.forEach((it, i) => {
    const quien = ruta + ", ítem " + (it?.id || (i+1));
    const error = mensaje => fallos.push(quien + ": " + mensaje);
    if (!it || typeof it !== "object" || Array.isArray(it)) { error("no es un objeto"); return; }
    if (typeof it.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(it.id)) error("ID inválido (1–40 letras minúsculas, números o guiones)");
    else if (vistos.has(it.id)) error("ID repetido"); else vistos.add(it.id);
    if (it.game !== juego) error("game debe ser " + juego);
    if (!(it.category === "todas" || (Array.isArray(it.category) && it.category.length && new Set(it.category).size===it.category.length && it.category.every(c => CATEGORIAS.includes(c))))) error("categoría inválida");
    if (tipoAdulto) {
      if (juego !== "verdad-o-reto" || it.intensity !== 3 || it.type !== tipoAdulto)
        error(tipoAdulto === "truth" ? "solo verdades +18 en este archivo" : "solo retos +18 en este archivo");
    } else if (ruta.endsWith("/adultos.json") && juego !== "verdad-o-reto") {
      if (it.intensity !== 3) error("nivel +18 obligatorio en este archivo");
    } else if (!INTENSIDADES.includes(it.intensity)) error("intensidad debe ser 1 o 2");
    if (!TIPOS[juego]?.includes(it.type)) error("tipo inválido para el juego");
    if (typeof it.text !== "string" || !it.text.trim()) error("falta texto");
    if (typeof it.active !== "boolean") error("active debe ser true o false");
    if (it.votos !== undefined && ![1, 2, 3].includes(it.votos)) error("votos debe ser 1, 2 o 3");
    if (it.region !== undefined && !["pe", "general"].includes(it.region)) error("región inválida");
    if (it.tema !== undefined && (typeof it.tema !== "string" || !it.tema.trim())) error("tema inválido");
    if (it.modalidades !== undefined && !(Array.isArray(it.modalidades) && it.modalidades.length && new Set(it.modalidades).size===it.modalidades.length && it.modalidades.every(m => m === "online" || m === "local"))) error("modalidades inválidas");
    if(it.type==="clave"&&(!it.par||it.par===it.text))error("falta la palabra parecida");
    if(it.type==="tabu"&&(!Array.isArray(it.evitar)||it.evitar.length!==5||it.evitar.some(t=>typeof t!=="string"||!t.trim())||new Set(it.evitar.map(t=>t.trim().toLowerCase())).size!==5))error("se necesitan cinco términos");
    if (it.type === "consigna" && (it.opciones !== undefined || it.personas !== undefined)) error("la consigna admite texto libre");
    if(it.type==="personal"&&!it.personas&&(!Array.isArray(it.opciones)||it.opciones.length<2))error("faltan las opciones");
    if (juego === "a-o-b" && !(Array.isArray(it.opciones) && it.opciones.length===2 && it.opciones.every(x=>typeof x==="string" && x.trim()) && it.opciones[0].trim()!==it.opciones[1].trim())) error("se requieren dos opciones distintas");
    if (juego === "verdad-o-reto") {
      if (ruta.endsWith("/verdades.json") && it.type !== "truth") error("solo verdades en este archivo");
      if (ruta.endsWith("/retos.json") && it.type !== "dare") error("solo retos en este archivo");
    }
  });
  return fallos;
}
