import express, { type ErrorRequestHandler } from "express";
import { AcessoController } from "./adapters/input/acesso-controller.js";
import { ConsoleController } from "./adapters/input/console-controller.js";
import { LojaController } from "./adapters/input/loja-controller.js";
import { CofreScrypt } from "./adapters/output/cofre-scrypt.js";
import { PagamentoSimulado, EmailSimulado } from "./adapters/output/simuladores.js";
import { RepositorioDaLojaPrisma } from "./adapters/output/persistence/repositorio-da-loja-prisma.js";
import { RepositorioDeAcessoPrisma } from "./adapters/output/persistence/repositorio-de-acesso-prisma.js";
import { RepositorioDeConsolePrisma } from "./adapters/output/persistence/repositorio-de-console-prisma.js";
import { ServicoDaLoja } from "./application/services/servico-da-loja.js";
import { ServicoDeAcesso } from "./application/services/servico-de-acesso.js";
import { ServicoDeConsole } from "./application/services/servico-de-console.js";
import { LocacaoController } from "./adapters/input/locacao-controller.js";
import { RequisicaoInvalida } from "./adapters/input/validacao.js";
import { RepositorioDeClientePrisma } from "./adapters/output/persistence/repositorio-de-cliente-prisma.js";
import { RepositorioDeJogoPrisma } from "./adapters/output/persistence/repositorio-de-jogo-prisma.js";
import { RepositorioDeLocacaoPrisma } from "./adapters/output/persistence/repositorio-de-locacao-prisma.js";
import { NaoAutorizado } from "./application/nao-autorizado.js";
import { NaoEncontrado } from "./application/nao-encontrado.js";
import { ServicoDeLocacao } from "./application/services/servico-de-locacao.js";
import { ErroDeDominio } from "./domain/erro-de-dominio.js";
import type { PrismaClient } from "./generated/prisma/client.js";

const tratarErro: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof RequisicaoInvalida) {
    res.status(400).json({ erro: erro.message });
  } else if (erro instanceof NaoAutorizado) {
    res.status(401).json({ erro: erro.message });
  } else if (erro instanceof NaoEncontrado) {
    res.status(404).json({ erro: erro.message });
  } else if (erro instanceof ErroDeDominio) {
    res.status(422).json({ erro: erro.message });
  } else if (erro.type === "entity.parse.failed") {
    res.status(400).json({ erro: "JSON inválido." });
  } else if (erro.type === "entity.too.large") {
    res.status(413).json({ erro: "Corpo da requisição muito grande." });
  } else {
    console.error(erro);
    res.status(500).json({ erro: "Erro interno do servidor." });
  }
};

export function criarLoja(prisma: PrismaClient) {
  return new ServicoDaLoja(new RepositorioDaLojaPrisma(prisma), new PagamentoSimulado(), [
    new EmailSimulado(),
  ]);
}

export function criarApp(prisma: PrismaClient, loja = criarLoja(prisma)) {
  const servico = new ServicoDeLocacao(
    new RepositorioDeLocacaoPrisma(prisma),
    new RepositorioDeJogoPrisma(prisma),
    new RepositorioDeClientePrisma(prisma),
  );
  const app = express();
  app.use(express.json());
  const acesso = new ServicoDeAcesso(new RepositorioDeAcessoPrisma(prisma), new CofreScrypt());
  const consoles = new ServicoDeConsole(new RepositorioDeConsolePrisma(prisma));
  app.use(new AcessoController(acesso).rotas);
  app.use(new LocacaoController(servico).rotas);
  app.use(new ConsoleController(consoles).rotas);
  const taxa = Number(process.env.COTACAO_USD ?? 5);
  app.use(new LojaController(loja, Number.isFinite(taxa) && taxa > 0 ? taxa : 5).rotas);
  app.use(express.static("dist/web"));
  app.use((_req, res) => res.status(404).json({ erro: "Rota não encontrada." }));
  app.use(tratarErro);
  return app;
}
