import { iniciarAmbienteTemporario } from "./ambiente-temporario.js";

const ambiente = await iniciarAmbienteTemporario();
console.log("Playloop · Demonstração com banco temporário");
console.log(ambiente.base);
console.log("Encerre com Ctrl+C para descartar os dados da apresentação.");

async function encerrar() {
  await ambiente.encerrar();
}
process.once("SIGTERM", encerrar);
process.once("SIGINT", encerrar);
