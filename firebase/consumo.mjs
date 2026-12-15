// Ejecutar con Node 22+ en Cloud Shell. Solo consulta series agregadas.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const proyecto = "fiesta-grupito";
const instancia = "fiesta-grupito-default-rtdb";
export async function consumo(token, consultar = fetch, fin = Date.now() - 5 * 60000) {
  const inicio = new Date(fin - 86400000).toISOString();
  const hasta = new Date(fin).toISOString();
  const informe = { instancia, inicio, hasta };
  for (const [campo, metrica, sumar] of [
    ["bytesSalida", "network/sent_bytes_count", true],
    ["bytesContenido", "network/sent_payload_bytes_count", true],
    ["picoConexiones", "network/active_connections", false],
    ["picoBytesAlmacenados", "storage/total_bytes", false],
  ]) {
    const url = new URL("https://monitoring.googleapis.com/v3/projects/" + proyecto + "/timeSeries");
    url.searchParams.set("filter", `metric.type="firebasedatabase.googleapis.com/${metrica}" AND resource.type="firebase_namespace" AND resource.labels.table_name="${instancia}"`);
    url.searchParams.set("interval.startTime", inicio);
    url.searchParams.set("interval.endTime", hasta);
    let acumulado = null;
    do {
      const respuesta = await consultar(url, {
        headers: { Authorization: "Bearer " + token }, redirect: "error",
        signal: AbortSignal.timeout(30000),
      });
      if (!respuesta.ok) throw Error("Cloud Monitoring respondió " + respuesta.status + ". Comprueba el proyecto, la API y el permiso de lectura de métricas.");
      const pagina = await respuesta.json();
      if (pagina.executionErrors?.length) throw Error("Métricas incompletas");
      for (const serie of pagina.timeSeries ?? []) {
        for (const punto of serie.points) {
          const n = Number(punto.value.int64Value ?? punto.value.doubleValue);
          if (!Number.isFinite(n)) throw Error("Dato inválido en " + metrica);
          acumulado = sumar ? (acumulado ?? 0) + n : Math.max(acumulado ?? 0, n);
        }
      }
      if (!pagina.nextPageToken) break;
      url.searchParams.set("pageToken", pagina.nextPageToken);
    } while (true);
    informe[campo] = acumulado;
  }
  return informe;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = execFileSync("gcloud", ["auth", "print-access-token"], { encoding: "utf8" }).trim();
  console.log(await consumo(token));
}
