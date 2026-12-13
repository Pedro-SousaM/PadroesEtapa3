import { criarApp, criarLoja } from "./app.js";
import { criarPrisma } from "./infrastructure/database/prisma.js";

const prisma = criarPrisma();
const porta = Number(process.env.PORT ?? 3000);
const loja = criarLoja(prisma);
const servidor = criarApp(prisma, loja).listen(porta, "127.0.0.1", () => {
  console.log(`Locadora disponível em http://127.0.0.1:${porta}/`);
});
const timer = setInterval(() => loja.processarPrazos().catch(console.error), 60_000);
timer.unref();

function encerrar() {
  clearInterval(timer);
  servidor.close(async () => {
    await prisma.$disconnect();
  });
}

process.once("SIGINT", encerrar);
process.once("SIGTERM", encerrar);
