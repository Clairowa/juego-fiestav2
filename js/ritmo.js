// Heurística local para las preguntas. No se envía a la sala ni modifica las cartas.
const preguntas = new Set(["question", "statement", "truth", "dare", "choice", "personal", "consigna"]);
const normalizar = texto => texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const suaves = new Set(["humor", "comida", "musica", "viajes", "creatividad", "ingenio",
  "baile", "planes", "costumbres", "casa", "vida diaria", "tecnologia", "recuerdos"]);
const intensos = new Set(["secretos", "confesiones", "intimidad", "humor negro", "sexo", "ex",
  "limites", "deseo", "roche", "chisme", "chismes"]);

// Dos cartas pueden llevar temas distintos y referirse a la misma situación.
// Se permiten varias coincidencias, también en las dos respuestas de A o B.
// Cada motivo ocupa un bit de la máscara de contexto (hasta 32).
const motivos = [
  /\b(escuel|colegio|recreo|cuaderno|infancia|promocion|profesor|examen)/,
  /\b(foto|selfi|retrat|camara|video)/,
  /\b(mudanza|conviv|depa(rta)?\b|mueble|piso compartido)/,
  /\b(sorpresa|cumpleano|torta|regalo|regalar)/,
  /\b(apodo|sobrenombre|nombre falso|alias)/,
  /\b(deport|partido|gol\b|futbol|campeon|estadio|penal\b)/,
  /\b(anillo|novios|boda|matrimonio|casamiento|recien casados)/,
  /\b(papelon|verguenza|bochorno|roche\b|meter la pata|meti la pata)/,
  /\b(mentir|menti\b|excusa|pretexto|coartada)/,
  /\b(mascota|perro|gato\b|adoptar|animal)/,
  /\b(celos|toxic|peleas?\b|discut|llevar\w* (mal|peor)|menos se llevar|peor pareja)/,
  /\b(ex\b|volver con|relacion pasada|reconcili)/,
  /\b(infiel|infidel|engana|cuernos|doble vida)/,
  /\b(pareja (ideal|perfecta)|hacer buena pareja|serian pareja|siendo pareja|parecen una pareja|compatib|juntarias|emparej)/,
  /\b(bes[ao]|besit|besu|chapar\b)/,
  /\b(fantasia|erotic|deseo|sexual|sexo\b|preservativ|intimidad)/,
  /\b(confes|secreto|chism|ocult|guardar silencio)/,
  /\b(chat|whatsapp|mensaje|audio|visto\b|escribi|enviar|mandar\w* (un|una) (foto|nota))/,
  /\b(historia[s]? de insta|like|redes sociales|stalk|perfil|seguidores|instagram)/,
  /\b(yape|deuda|prestam|cobr|pagar|pago\b|la cuenta|dinero|plata\b|soles\b)/,
  /\b(baile|bailar|bailando|pista de baile|coreograf)/,
  /\b(cantar|cantaria|cantado|musica|cancion|karaoke|playlist|serenata)/,
  /\b(combi|taxi|paradero|pasaje|bus\b|mototaxi)/,
  /\b(viaj|hotel|maleta|vacacion|aeropuerto|escapada)/,
  /\b(chifa|comer|comida|plato|pollo|comid|cocin|postre|hambre|menu\b)/,
  /\b(suegr|familia|padres|mama\b|papa\b)/,
  /\b(dormir|siesta|despert|ronc|dormid)/,
  /\b(muert|morir|fantasm|funeral|velorio|entierro|lapida|epitafio)/,
  /\b(cita a ciegas|primera cita|primera salida|plantad|desastre amoroso)/,
  /\b(ligar|coquet|indirect|crush|conquistar|seducir)/,
];
const cache = new WeakMap();

export function perfilCarta(carta) {
  if (!preguntas.has(carta.type) || (carta.type === "consigna" && carta.game !== "cuanto-me-conoces")) return null;
  if (cache.has(carta)) return cache.get(carta);
  const tema = normalizar(carta.tema || "");
  const texto = normalizar([carta.text, ...(carta.opciones || [])].join(" "));
  const contexto = motivos.reduce((bits, patron, i) => patron.test(texto) ? bits | (1 << i) : bits, 0);
  const fuerte = intensos.has(tema) || /\b(infiel|infidelidad|sexo|sexual|erotic|fantasia|confesar|ex\b|celos|verguenza|atrevid)/.test(texto);
  const tension = fuerte ? 3 : suaves.has(tema) && !(carta.votos > 1) ? 1 : 2;
  const perfil = { tema, contexto, tension };
  cache.set(carta, perfil);
  return perfil;
}

// Preferencias, nunca filtros. La variedad y las cartas sin usar tienen prioridad.
export function ritmo(mazo, previas, total) {
  if (!perfilCarta(mazo[0])) return null;
  // Con pocos temas fuertes, conservar algunos para el último cuarto.
  const reserva = Math.ceil(total / 4);
  let fuertes = mazo.filter(c => perfilCarta(c)?.tension === 3).length;
  const ultimas = previas.slice(-3).map(perfilCarta).reverse();
  return {
    coste(carta, indice) {
      const { contexto, tension } = perfilCarta(carta);
      const parte = total < 3 ? 0.5 : indice / (total - 1);
      const objetivo = parte < 0.25 ? 1 : parte >= 0.75 ? 3 : 2;
      let puntos = total < 3 ? 0 : Math.abs(tension - objetivo) * (objetivo === 2 ? 2 : 4);
      if (total >= 3 && parte < .75 && tension === 3 && fuertes <= reserva) puntos += 4;
      if (contexto & ultimas[0]?.contexto) puntos += 11;
      if (contexto & ultimas[1]?.contexto) puntos += 5;
      if (contexto & ultimas[2]?.contexto) puntos += 2;
      return puntos;
    },
    avanzar(carta) {
      const perfil = perfilCarta(carta);
      if (perfil.tension === 3) fuertes--;
      ultimas.unshift(perfil);
      if (ultimas.length > 3) ultimas.pop();
    }
  };
}
