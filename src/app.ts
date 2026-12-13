import express, { type ErrorRequestHandler } from "express";
import { LocacaoController } from "./adapters/input/locacao-controller.js";
import { RequisicaoInvalida } from "./adapters/input/validacao.js";
import { RepositorioDeClientePrisma } from "./adapters/output/persistence/repositorio-de-cliente-prisma.js";
import { RepositorioDeJogoPrisma } from "./adapters/output/persistence/repositorio-de-jogo-prisma.js";
import { RepositorioDeLocacaoPrisma } from "./adapters/output/persistence/repositorio-de-locacao-prisma.js";
import { NaoEncontrado } from "./application/nao-encontrado.js";
import { ServicoDeLocacao } from "./application/services/servico-de-locacao.js";
import { ErroDeDominio } from "./domain/erro-de-dominio.js";
import type { PrismaClient } from "./generated/prisma/client.js";

const tratarErro: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof RequisicaoInvalida) {
    res.status(400).json({ erro: erro.message });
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

export function criarApp(prisma: PrismaClient) {
  const servico = new ServicoDeLocacao(
    new RepositorioDeLocacaoPrisma(prisma),
    new RepositorioDeJogoPrisma(prisma),
    new RepositorioDeClientePrisma(prisma),
  );
  const app = express();
  app.use(express.json());
  app.use(new LocacaoController(servico).rotas);
  app.use((_req, res) => res.status(404).json({ erro: "Rota não encontrada." }));
  app.use(tratarErro);
  return app;
}
