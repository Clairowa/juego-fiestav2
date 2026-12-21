// Validación local para escribir el código sin cargar Firebase.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ"; // sin I, L ni O para que no se confundan con 1 y 0
export const normalizarCodigo = txt => [...String(txt || "").toUpperCase()].filter(c => ALFABETO.includes(c)).join("").slice(0, 4);
export const codigoAzar = () => Array.from({ length: 4 }, () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]).join("");
