// Reglas de jugadores que comparten las dos modalidades (sala en línea y un solo celular). Sin Firebase ni pantallas.
export const MIN_JUGADORES = 2, MAX_JUGADORES = 15, MAX_NOMBRE = 14;

// Espacios de más fuera y como máximo 14 caracteres.
export const limpiarNombre = txt => String(txt == null ? "" : txt).replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE).trim();

// Si el nombre ya existe, pasa a "Nombre (2)", "Nombre (3)"... sin pasar de 14 caracteres.
export function nombreUnico(nombre, existentes) {
  const usados = new Set(existentes.map(n => String(n).toLowerCase()));
  if (!usados.has(nombre.toLowerCase())) return nombre;
  for (let n = 2; n < 100; n++) {
    const suf = ` (${n})`, c = nombre.slice(0, MAX_NOMBRE - suf.length).trimEnd() + suf;
    if (!usados.has(c.toLowerCase())) return c;
  }
  return nombre;
}
