import { criarApp } from "./app.js";
import { criarPrisma } from "./infrastructure/database/prisma.js";

const prisma = criarPrisma();
const porta = Number(process.env.PORT ?? 3000);
const servidor = criarApp(prisma).listen(porta, "127.0.0.1", () => {
  console.log(`Locadora disponível em http://127.0.0.1:${porta}/jogos`);
});

function encerrar() {
  servidor.close(async () => {
    await prisma.$disconnect();
  });
}

process.once("SIGINT", encerrar);
process.once("SIGTERM", encerrar);
