// El anfitrión arbitra los intentos con la hora de recepción de Firebase.
// Las respuestas acertadas nunca se copian al chat.
export function normalizarIntento(texto) {
  return texto.toLowerCase().normalize("NFC").replace(/[áéíóúü]/g, c => c.normalize("NFD")[0])
    .replace(/[^a-z0-9ñ]+/g, " ").trim().replace(/^(?:el|la|los|las|un|una|unos|unas) /, "");
}
export const premioIntento = (total, anteriores) => Math.max(5, total - 1) - anteriores;

export function recibirIntentos(s, pendientes, palabra) {
  if (s.phase !== "dibujar" || !s.chat) return s;
  const { inicio } = s.chat;
  const intentos = Object.entries(pendientes)
    .filter(([, p]) => p?.inicio === inicio && Number.isFinite(p.at) && p.at >= inicio && p.at < s.end
      && typeof p.texto === "string" && p.texto.length <= 40)
    .sort(([u,a],[v,b]) => a.at - b.at || s.ids.indexOf(u) - s.ids.indexOf(v));
  const chat = structuredClone(s.chat);
  const puntos = s.points.slice();
  let fin = s.end;
  for (const [uid, p] of intentos) {
    const i = s.ids.indexOf(uid);
    if (i < 0 || i === s.i || p.at >= fin || chat.aciertos.some(x => x.uid === uid)) continue;
    const intento = normalizarIntento(p.texto);
    if (!intento) continue;
    const nombre = s.names[i];
    if (intento === normalizarIntento(palabra)) {
      const premio = premioIntento(s.names.length, chat.aciertos.length);
      if (!chat.aciertos.length) {
        chat.premio = Math.ceil((inicio + 60000 - p.at) / 20000);
        puntos[s.i] += chat.premio;
      }
      puntos[i] += premio;
      chat.aciertos.push({ uid, nombre, puntos: premio });
      chat.mensajes.push({ nombre, puntos: premio });
      // Deja cinco segundos para la última respuesta sin aumentar el tiempo.
      fin = Math.min(fin, Math.max(p.at + 5000, fin - 5000));
    } else {
      chat.mensajes.push({ nombre, texto: p.texto.trim() });
    }
  }
  chat.mensajes = chat.mensajes.slice(-5);
  return { ...s, chat, points: puntos, end: fin };
}
