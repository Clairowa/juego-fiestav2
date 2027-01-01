import { barajar } from "../js/content-manager.js?v=20.4.0";

// Ni el orden del teléfono ni las vistas públicas distinguen a los testigos.
const variantes = ["Clásico", "Expediente", "Falso testimonio"];
const esTestigo = s => s.testigos.includes(s.i);
const expediente = s => s.deck[s.pos % s.deck.length];
const anonima = (s, titulo, botones, nota, campo) => ({
  privado:true, title:titulo, note:nota, buttons:botones, campo,
  escena:esTestigo(s) ? {tipo:"archivo",sello:"Testigo · Caso "+s.caso,persona:s.sospechoso,nombre:s.names[s.sospechoso]}
    : {tipo:"archivo",sello:"Caso "+s.caso+" · Confidencial"},
  tituloPublico:"Caso " + s.caso + " · " + (s.phase === "declarar" ? "Declaraciones" : "Voto secreto"),
  publico:"Turno " + (s.i+1) + " de " + s.names.length + ". El sospechoso también investiga."
});
function abrir(s) {
  const orden = barajar(s.names.map((_,i)=>i));
  if (orden[0] === s.sospechoso) orden.reverse();
  s.sospechoso = orden[0];
  s.testigos = orden.slice(1, 1 + Math.min(4, Math.max(2, Math.floor(s.names.length * .4))));
  s.falso = s.modo === 2 ? s.testigos[0] : -1;
  s.caso++;
  s.i = 0;
  s.phase = "declarar";
  s.pistas = [];
  s.preguntas = [];
  s.votos = [];
  s.mentiras = [];
}
function ordenPublico(s) {
  s.i = 0;
  s.pistas = barajar(s.pistas);
  s.indice = 0;
  s.phase = s.pistas.length ? "evidencia" : "sinPistas";
}
const lineas = s => s.pistas.map((p,i)=> (i+1)+". "+p.texto);
function resolver(s) {
  const sospechoso = s.sospechoso;
  const aciertos = s.votos.filter(x=>x===sospechoso).length;
  const falsa = s.pistas.findIndex(p=>p.autor===s.falso);
  s.votos.forEach((v,i)=>{
    if (v===sospechoso) s.puntos[i]++;
    if (s.modo===2 && s.mentiras[i]===(falsa<0?s.pistas.length:falsa)) s.puntos[i]++;
  });
  s.aciertos = aciertos;
  s.falsa = falsa;
  s.i = sospechoso;
  s.phase = "captura";
  s.preguntas = barajar(s.preguntas);
}
function vista(s) {
  const nombre = s.names[s.sospechoso];
  const panel = {tipo:"puntos", valores:s.puntos};
  const testigo = s.testigos && esTestigo(s);
  switch (s.phase) {
    case "inicio": return { title:"¿Cómo investigamos?", note:"Los testigos dan pistas. El resto intenta descubrir a quién describen. ¡Puedes ser tú!", buttons:variantes };
    case "declarar":
      if (!testigo) return anonima(s,"Eres detective",["Enviar pregunta","Seguir sin preguntar"],
        "Después de leer las pistas, votarás. Podrías ser tú. Si quieres, deja una pregunta para la defensa.",
        "Ej. ¿Cuál es tu coartada?");
      return anonima(s, "Describe a "+nombre, ["Enviar pista anónima","Pasar"],
        (s.i===s.falso ? "Te toca mentir. Inventa una pista que parezca real." : s.modo===1 ? expediente(s).text : "Escribe algo real que el grupo reconozca.")
        +" Sin nombres ni datos íntimos.", s.i===s.falso ? "Inventa un detalle…" : "Ej. Pide ají hasta para la sopa");
    case "sinPistas": return {title:"Caso sin pistas",note:"Todos los testigos pasaron. No se suman puntos.",buttons:["Cerrar caso"]};
    case "evidencia": return {title:s.pistas[s.indice].texto, note:s.modo===2 ?
      "Una pista puede ser inventada. ¿A quién describen?" : "Lean la pista en voz alta. ¿A quién describe?",
      escena:{tipo:"prueba", sello:"Prueba "+(s.indice+1)+" / "+s.pistas.length},
      buttons:[s.indice+1<s.pistas.length ? "Siguiente pista" : "Abrir votación"]};
    case "acusar": {
      const v = testigo ? anonima(s,"Eres testigo",[s.modo===2?"Entendido, seguir":"Cerrar mi turno"],"Ya conoces el nombre, así que no votas. Sigue sin revelar tu rol.") :
        anonima(s,"¿A quién describen?",[...s.names,"Pasar"],"Toca un nombre. Puedes elegirte. Si aciertas, sumas 1 punto.");
      // En esta modalidad todos hacen un segundo paso, incluso quienes conocen la respuesta.
      v.escena = { tipo:"lista", filas:lineas(s), personas:!testigo };
      return v;
    }
    case "detectar": {
      const v = testigo ? anonima(s,"Mantén el secreto",["Cerrar mi turno"],"Solo los detectives votan por la pista falsa. No digas cuál era la tuya.") :
        anonima(s,"¿Qué pista es falsa?",[...s.pistas.map((_,i)=>"Pista "+(i+1)),"Ninguna","Pasar"],
        "Si nadie inventó una pista, elige Ninguna. Acierta para sumar 1 punto.");
      v.escena = {tipo:"lista", filas:lineas(s)};
      return v;
    }
    case "captura": case "defensa": {
      const defensa = s.phase==="defensa";
      return {title:nombre, escena:{tipo:"ficha", persona:s.sospechoso, sello:defensa?"Derecho a réplica":"Sospechoso identificado",
        aciertos:s.aciertos, falsa:defensa ? -1 : s.falsa, filas:defensa ? s.preguntas.slice(0,2) : lineas(s)},
        note:defensa ? (s.preguntas.length ? nombre+", responde en voz alta o por llamada." : nombre+", ¿cómo explicas las pistas? Tienes 20 segundos.") :
          "Aciertos de los detectives · "+s.aciertos+" de "+(s.names.length-s.testigos.length)+". "+nombre+", elige si quieres defenderte."+
          (s.modo===2 && s.falsa<0 ? " No hubo pista falsa." : ""),
        clock:s.end, duracion:20, buttons:defensa ? ["Terminar defensa"] : ["Defenderme · 20 s","Ir directo a los autores"]};
    }
    case "autor": return { title:s.pistas[s.indice].texto, note:nombre+", ¿quién escribió esta pista? Suma 1 punto si aciertas.",
      escena:{tipo:"lista",personas:true,sello:"Autor "+(s.indice+1)+" de "+s.pistas.length},
      buttons:[...s.names.map((n,i)=>i===s.i?null:n),"Pasar"] };
    case "veredicto": return {title:s.ultimo, note:s.pistas[s.indice].texto,
      escena:{tipo:"autor",persona:s.pistas[s.indice].autor,nombre:s.names[s.pistas[s.indice].autor],sello:"Autor de la pista "+(s.indice+1)},
      buttons:[s.indice+1<s.pistas.length?"Otra declaración":"Cerrar caso"]};
    case "cierre": return {title:"Caso "+s.caso+" cerrado",note:"Puntos acumulados. Otro caso mantiene el marcador y cambia los roles.",panel, buttons:["Otro caso","Finalizar partida"]};
    case "fin": return {title:"Archivo cerrado",panel,note:"Un punto por identificar al sospechoso, al autor o una pista falsa."};
  }
}
function autores(s) {
  delete s.end;
  s.indice=0;
  s.phase="autor";
}
function cerrar(s) {
  s.phase="cierre";
  s.i=0;
  // Conservar solo la puntuación entre casos.
  delete s.pistas; delete s.preguntas; delete s.testigos;
  delete s.votos; delete s.mentiras; delete s.ultimo;
}
function siguiente(s) {
  s.phase="acusar";
  if (++s.i===s.names.length) resolver(s);
}
function actuar(s,a,t,now) {
  switch(s.phase) {
    case "inicio":
      s.modo=a; s.puntos=s.names.map(()=>0); s.caso=0; abrir(s); break;
    case "declarar":
      if (esTestigo(s)) {
        if (!a) s.pistas.push({autor:s.i,texto:t});
        s.pos++;
      } else if (!a) s.preguntas.push(t);
      if (++s.i===s.names.length) ordenPublico(s);
      break;
    case "evidencia":
      if (++s.indice===s.pistas.length) {s.i=0; s.phase="acusar";}
      break;
    case "acusar":
      if (!esTestigo(s)) s.votos[s.i]=a;
      if (s.modo===2) s.phase="detectar";
      else siguiente(s);
      break;
    case "detectar":
      if (!esTestigo(s)) s.mentiras[s.i]=a;
      siguiente(s); break;
    case "captura":
      if (a) autores(s);
      else {s.phase="defensa"; s.end=now+20000;}
      break;
    case "defensa": autores(s); break;
    case "autor": {
      const p=s.pistas[s.indice];
      const ok=p.autor===a;
      if (ok) s.puntos[s.i]++;
      s.ultimo=(ok?"¡Acierto! +1 · ":"Lo escribió ")+s.names[p.autor];
      s.phase="veredicto"; break;
    }
    case "veredicto":
      if (++s.indice===s.pistas.length) cerrar(s);
      else s.phase="autor";
      break;
    case "sinPistas": cerrar(s); break;
    case "cierre": if (a) s.phase="fin"; else abrir(s);
  }
}
function ausencia(s,host) {
  switch(s.phase) {
    case "declarar": actuar(s,1); break;
    case "acusar": case "detectar": siguiente(s); break;
    case "captura": case "autor": case "veredicto": cerrar(s); break;
    default: s.i=host;
  }
}
export default {vista, actuar, ausencia, tiempo:autores,
  ofrecidas:(_,s)=>s.phase==="declarar" && s.modo===1 && esTestigo(s)?[expediente(s)]:[]};
