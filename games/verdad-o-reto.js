// Dos cartas por turno; la elección es voluntaria, sin puntuaciones ni castigos.
export default {
  id: "verdad-o-reto", tipoRespuesta: "turno", segundos: 60,
  validar(resp, f) { return ["truth", "dare", "pass"].includes(resp) && f.fase === "pregunta" && (f.modalidad === "local" || f.yo === f.turno); },
  elegir(respuestas, pareja) {
    const tipo = Object.values(respuestas || {}).find(v => v === "truth" || v === "dare" || v === "pass");
    return pareja?.find(i => i.type === tipo) || null;
  }
};
