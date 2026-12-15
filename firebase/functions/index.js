import { onSchedule } from "firebase-functions/v2/scheduler";
import { defineBoolean } from "firebase-functions/params";
import { applicationDefault } from "firebase-admin/app";
import { cliente, limpiar } from "./limpieza.js";

const aplicar = defineBoolean("BORRAR_SALAS_ABANDONADAS", { default: false });
export const limpiarSalas = onSchedule({
  schedule: "every 24 hours", timeZone: "Etc/UTC", region: "us-central1",
  maxInstances: 1, concurrency: 1, timeoutSeconds: 540, retryCount: 0,
}, async () => {
  if (process.env.GCLOUD_PROJECT !== "fiesta-grupito") throw Error("Proyecto no configurado");
  const token = await applicationDefault().getAccessToken();
  const pedir = cliente("https://fiesta-grupito-default-rtdb.firebaseio.com/", token.access_token);
  const resultado = await limpiar(pedir, { aplicar: aplicar.value() });
  console.info({ aplicar: aplicar.value(), ...resultado });
});
