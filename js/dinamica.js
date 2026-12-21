// El catálogo es opcional. Una conexión lenta no debe frenar el inicio.
let carga;
export function cargarEventos() {
  if (!carga) {
    const controlador = new AbortController();
    const limite = setTimeout(() => controlador.abort(), 2500);
    carga = fetch("data/content/eventos.json?v=19.7.1", { signal: controlador.signal })
      .then(r => {
        if (!r.ok) throw Error("No se pudo leer el catálogo de eventos");
        return r.json();
      })
      .catch(() => { carga = null; return {}; })
      .finally(() => clearTimeout(limite));
  }
  return carga;
}

// Reproducible desde el mazo y el historial. Un repintado no vuelve a sortear.
export function muestra(clave) {
  let n = 2166136261;
  for (const c of clave) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n = Math.imul(n ^ n >>> 16, 0x45d9f3b);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

export function detectar(juego, jugadores, rondas, online) {
  const ids = jugadores.map(j => j.id), n = ids.length;
  const actual = rondas.at(-1), votos = actual.respuestas || {};
  const ultimas = (k, fn) => rondas.length >= k && rondas.slice(-k).every(fn);
  const evento = (id, implicados = []) => ({ id, implicados });
  if (juego.tipoRespuesta === "turno") {
    if (actual.ultimoShot) return evento("seguro");
    const autor = h => h.turno ?? Object.keys(h.respuestas)[0];
    const turno = autor(actual);
    if (!turno) return;
    const propias = rondas.filter(h => autor(h) === turno);
    const tipo = votos[turno] ?? votos.grupo;
    const veces = tipo === "pass" ? 2 : 3;
    if (propias.length >= veces && propias.slice(-veces).every(h =>
      (h.respuestas[turno] ?? h.respuestas.grupo) === tipo)) {
      if (tipo === "pass") return evento("pasar");
      if (tipo === "truth") return evento("texto");
      if (tipo === "dare") return evento("exito");
    }
    const previo = propias.at(-2)?.respuestas;
    if (tipo === "truth" && (previo?.[turno] ?? previo?.grupo) === "dare") return evento("volteo");
    if (tipo === "dare") return evento("pacto");
    return;
  }
  const r = juego.resumir(votos, jugadores);
  if (!r.total || r.sinRespuesta) return;
  if (juego.tipoRespuesta === "confesion") {
    const si = (h,id) => h.respuestas.grupo?.includes(id) ?? h.respuestas[id] === true;
    if (!r.si) return evento("limpio");
    if (!r.no) return evento("cementerio");
    if (n < 4) return;
    if (r.si === 1) return evento("traidor", ids.filter(id => si(actual,id)));
    if (r.no === 1) return evento("santo", ids.filter(id => !si(actual,id)));
    const racha = ids.filter(id => ultimas(3,h => si(h,id)));
    if (racha.length === 1) return evento("pasado",racha);
    if (r.si === r.no) return evento("mitades");
    if (r.si === 2 && n >= 5) return evento("complices",ids.filter(id => si(actual,id)));
  } else if (juego.tipoRespuesta === "eleccion") {
    const voto = (h,id) => (h.respuestas.grupo ?? h.respuestas)[id];
    if (n >= 4 && Math.min(r.a,r.b) === 1)
      return evento("rarito",ids.filter(id => voto(actual,id) === (r.a === 1 ? "A" : "B")));
    for (const igual of [false,true]) {
      if (ids.some((a,i) => ids.slice(i+1).some(b => ultimas(5,h =>
        voto(h,a) && voto(h,b) && (voto(h,a) === voto(h,b)) === igual))))
        return evento(igual ? "almas" : "divorcio");
    }
    if (n >= 5 && Math.abs(r.a-r.b) === 1) return evento("recuento");
    if (r.a === r.b) return evento("pais");
    if (!r.a || !r.b) return evento("mente");
  } else {
    const marco = (h,a,b) => Object.values(h.respuestas[a] || {}).includes(b);
    if (online && r.max === n) return evento("funado");
    if (r.ganadores.length >= 3) return evento("guerra");
    if (r.ganadores.length === 1 && ultimas(3,h => {
      const g = juego.resumir(h.respuestas,jugadores).ganadores;
      return g.length === 1 && g[0] === r.ganadores[0];
    })) return evento("reincidente");
    if (n >= 3 && r.ganadores.length === 2 &&
        (online ? ids.every(id=>votos[id] != null) : Array.isArray(votos.grupo)))
      return evento("gemelos");
    if (!online) return;
    if (ids.some(a => ids.some(b => a !== b && ultimas(3,h => marco(h,a,b))))) return evento("obsesion");
    if (ids.some(a => ids.some(b => a !== b && marco(actual,a,b) && marco(actual,b,a)))) return evento("duda");
    if (ids.some(b => ultimas(5,h => Object.keys(h.respuestas).length && !ids.some(a => marco(h,a,b)))))
      return evento("intocable");
  }
}

export function sorpresa(f, turnos, juego, catalogo, azar = muestra) {
  if (f.fase !== "resultados" || !catalogo) return;
  const ronda = turnos ? f.grupo || f.jugadores.length : 1;
  const semilla = f.semilla ?? JSON.stringify([f.sala?.meta.created,f.sala?.meta.order]);
  const vistos = new Set(), historial = [];
  let ultima = -3;
  for (const h of [...f.historial, f]) {
    historial.push(h);
    const numero = Math.floor(h.q / ronda);
    if (numero - ultima < 3) continue;
    const candidato = detectar(juego,f.jugadores,historial,f.modalidad === "online");
    if (!candidato || vistos.has(candidato.id)) continue;
    const dato = catalogo[candidato.id];
    if (!dato || dato.juego !== juego.id || azar(semilla + "/" + h.q + "/" + candidato.id) >= dato.probabilidad / 100) continue;
    if (h === f) return { ...dato, ...candidato, suerte: muestra(semilla + "/poder/" + h.q) };
    vistos.add(candidato.id);
    ultima = numero;
  }
}

export function premios(juego, { historial, jugadores }) {
  const premios = [];
  function destacar(titulo, detalle, valor) {
    const filas = jugadores.map((j) => [j.name, valor(j.id)]);
    const max = Math.max(0, ...filas.map((x) => x[1]));
    if (max)
      premios.push([
        titulo,
        filas
          .filter((x) => x[1] === max)
          .map((x) => x[0])
          .join(" · "),
        detalle(max),
      ]);
  }
  if (juego.tipoRespuesta === "turno") {
    for (const [tipo, titulo] of [
      ["dare", "Sin miedo al ridículo"],
      ["truth", "Micrófono abierto"],
    ]) {
      destacar(
        titulo,
        (n) => n + " × " + (tipo === "truth" ? "Verdad" : "Reto"),
        (id) =>
          historial.filter(
            (h) =>
              h.item?.type === tipo &&
              (h.turno ?? Object.keys(h.respuestas)[0]) === id,
          ).length,
      );
    }
  } else {
    const rs = historial.map((h) => juego.resumir(h.respuestas, jugadores));
    if (juego.tipoRespuesta === "confesion") {
      const si = rs.reduce((n, r) => n + r.si, 0),
        no = rs.reduce((n, r) => n + r.no, 0);
      if (si + no)
        premios.push([
          si === no
            ? "Mitad santos, mitad caos"
            : si > no
              ? "Archivo desclasificado"
              : "Club de inocentes",
          "Todo el grupo",
          si + " sí · " + no + " nunca",
        ]);
    } else if (juego.tipoRespuesta === "eleccion") {
      const empates = rs.filter((r) => r.mayoria === "empate").length;
      if (empates)
        premios.push([
          "Ni con árbitro",
          "Todo el grupo",
          empates + " en empate",
        ]);
      destacar(
        "A contracorriente",
        (n) => n + " en minoría",
        (id) =>
          rs.filter((r, i) => {
            const v = historial[i].respuestas;
            return (
              !(jugadores.length >= 4 && Math.min(r.a,r.b) === 1) &&
              r.a &&
              r.b &&
              r.a !== r.b &&
              (v.grupo ?? v)[id] === (r.a < r.b ? "A" : "B")
            );
          }).length,
      );
      if (!premios.length && !rs.some(r => r.a && r.b) && rs.some((r) => r.total >= 2))
        premios.push([
          "Mente colmena",
          "Todo el grupo",
          "Siempre coincidieron al votar juntos",
        ]);
    } else {
      destacar(
        "La funa de la noche",
        (n) => n + (n === 1 ? " voto" : " votos"),
        (id) =>
          rs.reduce(
            (n, r) => n + (r.filas.find((x) => x.id === id)?.votos || 0),
            0,
          ),
      );
      const conVotos = rs.filter((r) => r.total);
      if (conVotos.length > 1)
        destacar(
          "Bajo sospecha",
          (n) => n + (n === 1 ? " vez" : " veces") + " en primer lugar",
          (id) => conVotos.filter((r) => r.ganadores.includes(id)).length,
        );
    }
  }
  return premios;
}

// El identificador del reparto es común a todos los clientes, incluso tras reconectar.
export function eventoCartas(p,ataques,catalogo,azar=muestra) {
  if (p.phase !== "over") return;
  const id = ataques.includes(p.top.valor) ? "factura" : p.counts.includes(1) ? "fotofinal" : null;
  if (id && azar(p.match+"/"+id) < catalogo[id]?.probabilidad/100) return id;
}
