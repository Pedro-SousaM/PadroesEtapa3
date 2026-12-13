import { randomBytes, scryptSync } from "node:crypto";
import { criarPrisma } from "../src/infrastructure/database/prisma.js";

const prisma = criarPrisma();
const clientes = [
  { id: 1, nome: "Ana Silva", email: "ana@example.com", telefone: "98900000001" },
  { id: 2, nome: "Bruno Costa", email: "bruno@example.com", telefone: "98900000002" },
];
const plataformas = [
  { id: 1, nome: "Xbox" },
  { id: 2, nome: "PC" },
  { id: 3, nome: "PS4" },
];
const jogos = [
  { id: 1, titulo: "Forza Horizon 5" },
  { id: 2, titulo: "Stardew Valley" },
  { id: 3, titulo: "Hollow Knight" },
  { id: 4, titulo: "Hades" },
  { id: 5, titulo: "Celeste" },
  { id: 6, titulo: "Cuphead" },
  { id: 7, titulo: "Dead Cells" },
  { id: 8, titulo: "Ori and the Will of the Wisps" },
];
const precos = [
  { jogoId: 1, plataformaId: 1, precoDiarioCentavos: 750 },
  { jogoId: 1, plataformaId: 2, precoDiarioCentavos: 500 },
  { jogoId: 2, plataformaId: 2, precoDiarioCentavos: 325 },
  { jogoId: 2, plataformaId: 3, precoDiarioCentavos: 450 },
  { jogoId: 3, plataformaId: 1, precoDiarioCentavos: 550 },
  { jogoId: 3, plataformaId: 2, precoDiarioCentavos: 400 },
  { jogoId: 3, plataformaId: 3, precoDiarioCentavos: 500 },
  { jogoId: 4, plataformaId: 2, precoDiarioCentavos: 550 },
  { jogoId: 4, plataformaId: 3, precoDiarioCentavos: 600 },
  { jogoId: 5, plataformaId: 1, precoDiarioCentavos: 350 },
  { jogoId: 5, plataformaId: 2, precoDiarioCentavos: 300 },
  { jogoId: 6, plataformaId: 1, precoDiarioCentavos: 425 },
  { jogoId: 6, plataformaId: 2, precoDiarioCentavos: 400 },
  { jogoId: 6, plataformaId: 3, precoDiarioCentavos: 450 },
  { jogoId: 7, plataformaId: 2, precoDiarioCentavos: 375 },
  { jogoId: 7, plataformaId: 3, precoDiarioCentavos: 400 },
  { jogoId: 8, plataformaId: 1, precoDiarioCentavos: 500 },
  { jogoId: 8, plataformaId: 2, precoDiarioCentavos: 450 },
];

function gerarSenhaDeDemonstracao() {
  const salt = randomBytes(16);
  const hash = scryptSync(randomBytes(32), salt, 64);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

try {
  await prisma.$transaction(async (db) => {
    for (const cliente of clientes) {
      await db.cliente.upsert({
        where: { id: cliente.id },
        create: { ...cliente, senhaHash: gerarSenhaDeDemonstracao() },
        update: {},
      });
    }
    for (const plataforma of plataformas) {
      await db.plataforma.upsert({ where: { id: plataforma.id }, create: plataforma, update: {} });
    }
    for (const jogo of jogos) {
      await db.jogo.upsert({ where: { id: jogo.id }, create: jogo, update: {} });
    }
    for (const preco of precos) {
      const { jogoId, plataformaId } = preco;
      await db.jogoPlataforma.upsert({
        where: { jogoId_plataformaId: { jogoId, plataformaId } },
        create: { ...preco, estoque: jogoId === 4 ? 1 : 2 },
        update: {},
      });
    }
  });
  console.log("Clientes, jogos e diárias de demonstração disponíveis.");
} finally {
  await prisma.$disconnect();
}
