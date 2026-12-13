import { CofreScrypt } from "../src/adapters/output/cofre-scrypt.js";
import { ConstrutorDeConsole } from "../src/domain/entities/console.js";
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

const salao = [
  { nome: "Xbox Series", precoHoraCentavos: 1500, acessorios: ["Controle", "Headset"] },
  { nome: "PlayStation 5", precoHoraCentavos: 1600, acessorios: ["Controle DualSense", "Headset"] },
  { nome: "Nintendo Switch", precoHoraCentavos: 1000, acessorios: ["Joy-Con", "Grip"] },
];
const senhasDemonstracao = ["ana12345", "bruno12345"] as const;

try {
  const cofre = new CofreScrypt();
  const senhas = await Promise.all(senhasDemonstracao.map((senha) => cofre.gerar(senha)));
  await prisma.$transaction(async (db) => {
    for (const [indice, cliente] of clientes.entries()) {
      const senhaHash = senhas[indice];
      if (!senhaHash) throw new Error("Senha de demonstração ausente.");
      await db.cliente.upsert({
        where: { id: cliente.id },
        create: { ...cliente, senhaHash },
        update: { senhaHash },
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
    for (const aparelho of salao) {
      aparelho.acessorios.reduce(
        (construtor, nome) => construtor.comAcessorio(nome),
        new ConstrutorDeConsole().chamado(aparelho.nome).cobrando(aparelho.precoHoraCentavos),
      ).construir();
      await db.console.upsert({
        where: { nome: aparelho.nome },
        create: {
          nome: aparelho.nome,
          precoHoraCentavos: aparelho.precoHoraCentavos,
          acessorios: { create: aparelho.acessorios.map((nome) => ({ nome })) },
        },
        update: { precoHoraCentavos: aparelho.precoHoraCentavos },
      });
    }
  });
  console.log("Clientes, jogos, consoles e diárias de demonstração disponíveis.");
} finally {
  await prisma.$disconnect();
}
