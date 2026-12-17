// Los textos locales solo viven en memoria. En línea, hasta publicar, el
// motor recibe el índice de la consigna y la decisión de participar.
const candidatos = s => s.names.map((_, i) => i).filter(i => i !== s.i);
const consigna = s => s.deck[s.pos].text;

export function iniciar(s) {
  s.phase = "escribe";
  s.pos = s.deck.findIndex(c => c.type === "consigna");
  s.sobres = [];
}

function avanzarConsigna(s) {
  // Si todos cambian, se pueden recorrer más de 20 consignas en una vuelta.
  // Primero reutilizar las descartadas, nunca las que ya tienen respuesta.
  const usadas = new Set(s.sobres.filter(Boolean).map(x => x.pos));
  for (let salto = 1; salto < s.deck.length; salto++) {
    const pos = (s.pos + salto) % s.deck.length;
    if (s.deck[pos].type === "consigna" && !usadas.has(pos)) {
      s.pos = pos;
      return;
    }
  }
}

export function vista(s) {
  switch (s.phase) {
    case "escribe":
      return {
        privado: true,
        title: consigna(s),
        note: "Sin nombres. Puedes dejarlo en blanco o pasar." +
          (s.online ? " Se guarda solo en este celular hasta que decidas publicarlo. Si recargas, se pierde." : ""),
        // Solo el cliente con reserva local habilita la escritura en línea.
        campo: s.online ? null : "Tu respuesta (80 caracteres)",
        textoLibre: true,
        buttons: [s.online ? "Guardar en este celular" : "Guardar y ocultar", "Pasar", ...(s.cambio ? [] : ["Cambiar consigna"])],
      };
    case "publica":
      return {
        privado: true,
        ocultarTurno: true,
        title: "¿Publicar tu respuesta?",
        note: consigna(s) + "\nSe mostrará al grupo sin tu nombre. El anfitrión coordina la partida y puede identificarte en los datos de la sala.",
        publico: "Preparando la siguiente respuesta…",
        campo: "Revisa o vuelve a escribir tu respuesta",
        textoLibre: true,
        buttons: ["Publicar sin nombre", "Retirar respuesta"],
      };
    case "adivina":
      return {
        privado: true,
        title: "¿De quién es?",
        note: consigna(s) + "\n«" + s.texto + "»\nSi es tuya, simula un voto o pasa. No contará.",
        publico: consigna(s) + "\n«" + s.texto + "»",
        buttons: [...candidatos(s).map(i => s.names[i]), "Pasar"],
      };
    case "autoria":
      return {
        title: "Era de " + s.names[s.autor],
        note: s.enganio ? "¡Despistó a la mayoría! +1 para quien escribió." :
          s.hits.length ? "¡Un punto por acierto!" : "Nadie sumó esta vez.",
        panel: { tipo: "puntos", valores: s.points, aciertos: s.hits },
        buttons: [s.cola.length ? "Siguiente respuesta" : "Ver final"],
      };
  }
}

function votar(s, texto) {
  s.texto = texto;
  s.phase = "adivina";
  s.i = 0;
  s.acertaron = [];
  s.fallos = 0;
}

function abrir(s) {
  if (!s.cola.length) {
    s.phase = "fin";
    s.i = 0;
    delete s.sobres;
    delete s.cola;
    delete s.autor;
    return;
  }
  s.autor = s.cola.shift();
  const sobre = s.sobres[s.autor];
  s.pos = sobre.pos;
  if (s.online) {
    s.phase = "publica";
    s.i = s.autor;
  } else {
    votar(s, sobre.texto);
  }
  s.sobres[s.autor] = null;
}

export function actuar(s, a, t) {
  switch (s.phase) {
    case "escribe":
      if (a === 2) {
        s.cambio = true;
        avanzarConsigna(s);
        return;
      }
      if (s.online && a === 0 && t !== "listo") return "Actualiza el juego para participar.";
      if (a === 0 && t) s.sobres[s.i] = s.online ? { pos: s.pos } : { pos: s.pos, texto: t };
      s.cambio = false;
      if (++s.i < s.names.length) return avanzarConsigna(s);
      s.cola = s.orden.filter(i => s.sobres[i]);
      delete s.orden;
      return abrir(s);
    case "publica":
      if (!a && !t) return "Escribe una respuesta o retírala.";
      return a === 0 ? votar(s, t) : abrir(s);
    case "adivina": {
      const voto = candidatos(s)[a];
      if (s.i !== s.autor && voto !== undefined) {
        if (voto === s.autor) s.acertaron.push(s.i);
        else s.fallos++;
      }
      if (++s.i < s.names.length) return;
      s.enganio = s.fallos * 2 > s.names.length - 1;
      if (s.enganio) s.acertaron.push(s.autor);
      for (const i of s.acertaron) s.points[i]++;
      s.hits = s.acertaron.map(i => s.names[i]);
      delete s.acertaron;
      delete s.texto;
      s.phase = "autoria";
      s.i = 0;
      return;
    }
    case "autoria":
      return abrir(s);
  }
}
