import { el } from "./dom.js?v=19.8.0";
import { insignia } from "./insignias.js?v=19.8.0";

export const avisoConsulta = "Puede salir una encuesta de 5 s. Solo se muestran nombres si todos aceptan. Si no votas, se conserva el secreto.";

export function unanimidad(ids, marcas, veto) {
  return ids.length >= 4 && !veto && ids.every(id => marcas[id] === true);
}

export function consultar(f, evento, canal, avatar, alCerrar) {
  const grupo = f.jugadores, ids = grupo.map(j => j.id);
  const objetivo = grupo.filter(j => evento.implicados.includes(j.id));
  const zona = el("section", {class:"consulta-evento"});
  zona.dataset.evento = evento.id;
  const cuerpo = el("div", {});
  zona.append(el("header", {}, insignia(evento.titulo), el("h2", {}, evento.titulo)),
    el("p", {}, evento.texto), cuerpo);
  const boton = (texto, accion, estilo="sec") => {
    const b = el("button",{type:"button",class:"btn "+estilo},texto);
    b.onclick = accion;
    return b;
  };
  let siguiente, cerrado = false, reloj, limite, off, marcas = {}, veto = false, indice = 0;
  const detener = () => {
    clearInterval(reloj);
    clearTimeout(limite);
    off?.();
  };
  function terminar(revelar = false) {
    if (cerrado) return;
    cerrado = true;
    zona.classList.remove("votando");
    if (siguiente) siguiente.disabled = false;
    detener();
    alCerrar?.();
    cuerpo.replaceChildren(el("strong",{role:"status"},revelar ? "¡Se supo!" : "El secreto queda a salvo"));
    if (revelar) {
      for (const j of objetivo) cuerpo.append(el("div",{class:"revelado"},avatar(j),el("strong",{},j.name)));
      cuerpo.append(el("small",{},"Contar la historia es opcional."));
    }
  }
  const salvar = () => terminar(false);
  const omitir = canal ? null : boton("Omitir encuesta", salvar, "sec omitir-encuesta");
  function votar(fin, enviar) {
    zona.classList.add("votando");
    const tiempo = el("b", {});
    const barra = el("progress",{max:5,value:5,"aria-label":"Segundos para votar"});
    const personas = grupo.map(j=>el("span",{},avatar(j),j.name));
    const aceptar = boton("Que se sepa",() => elegir(true),"play");
    const negar = boton("Que se salve",() => elegir(false));
    function elegir(si) {
      if (cerrado || aceptar.disabled) return;
      aceptar.disabled = negar.disabled = true;
      if (canal) { aceptar.remove(); negar.remove(); cuerpo.append(el("small",{},"Esperando al grupo…")); }
      enviar(si && f.ahora() < fin);
    }
    const pregunta = {traidor:"¿Revelamos quién dijo que sí?",santo:"¿Revelamos quién dijo que nunca?",
      complices:"¿Revelamos a las dos personas?",pasado:"¿Revelamos quién lleva tres síes?",rarito:"¿Revelamos quién votó distinto?"};
    cuerpo.replaceChildren(el("strong",{},pregunta[evento.id]),barra,tiempo,el("div",{class:"fila-grupo"},...personas),aceptar,negar);
    if (omitir) cuerpo.append(omitir);
    let previo;
    const tick = () => {
      const s = Math.max(0,Math.ceil((fin-f.ahora())/1000));
      const estado = s+" s · "+Object.keys(marcas).length+" de "+ids.length+" votos";
      barra.value = Math.max(0,(fin-f.ahora())/1000);
      if (estado !== previo) {
        tiempo.textContent = previo = estado;
        personas.forEach((n,i)=>n.classList.toggle("listo",!!marcas[ids[i]]));
      }
      if (!s) {
        clearInterval(reloj);
        if (!canal) elegir(false);
        else cerrarOnline();
      }
    };
    reloj = setInterval(tick,200);
    tick();
    return () => { aceptar.disabled = negar.disabled = true; };
  }
  function pasar() {
    zona.classList.remove("votando");
    if (indice === grupo.length) return terminar(unanimidad(ids,marcas,veto));
    const j = grupo[indice];
    cuerpo.replaceChildren(el("strong",{},"Pásale el celular a "+j.name),
      boton("Soy "+j.name+" · 5 s",() => votar(f.ahora()+5000, si => {
        clearInterval(reloj);
        veto ||= !si;
        marcas[j.id] = true;
        indice++;
        pasar();
      }),"play"),omitir);
  }
  let bloquear, pendiente, iniciado = false;
  async function cerrarOnline() {
    bloquear?.();
    limite = setTimeout(salvar,2000);
    try {
      await pendiente;
      if (cerrado || !unanimidad(ids,marcas,veto)) return salvar();
      await canal.confirmar();
      terminar(true);
    } catch { salvar(); }
  }
  if (!canal) pasar();
  else if (grupo.some(j => j.online === false)) salvar();
  else {
    cuerpo.textContent = "Preparando la votación…";
    limite = setTimeout(salvar,4000);
    off = canal.observar(inicio => {
      if (cerrado || iniciado) return;
      if (!inicio) {
        if (f.esAnfitrion) canal.iniciar().catch(salvar);
        return;
      }
      iniciado = true;
      clearTimeout(limite);
      if (f.ahora() >= inicio+5000) return salvar();
      bloquear = votar(inicio+5000, si => {
        veto = !si;
        pendiente = canal.votar(si).catch(salvar);
      });
      if (marcas[f.yo]) bloquear();
    }, valor => {
      marcas = valor;
      if (marcas[f.yo]) bloquear?.();
    },salvar);
  }
  return { zona, get activa() { return !cerrado; }, cancelar: salvar, control(b) {
    if (!canal) {
      // Avanzar sin completar la encuesta local equivale a omitirla.
      b.addEventListener("click", salvar, {capture:true,once:true});
      return;
    }
    siguiente = b;
    b.disabled = !cerrado;
  } };
}
