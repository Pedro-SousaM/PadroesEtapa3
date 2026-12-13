import { Router } from "express";
import type { AcessoService } from "../../application/ports/input/acesso-service.js";
import { NaoAutorizado } from "../../application/nao-autorizado.js";
import type { Cliente } from "../../domain/entities/cliente.js";
import { objeto, textoLimitado } from "./validacao.js";

function apresentar(cliente: Cliente) {
  return {
    id: cliente.id,
    nome: cliente.nome,
    email: cliente.email,
    telefone: cliente.telefone,
  };
}

function lerToken(autorizacao: string | undefined) {
  const token = autorizacao?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) throw new NaoAutorizado("Sessão inválida.");
  return token;
}

function lerSenha(valor: unknown) {
  return textoLimitado(valor, "senha", 72);
}

export class AcessoController {
  readonly rotas = Router();

  constructor(acesso: AcessoService) {
    this.rotas.post("/cadastro", async (req, res) => {
      const corpo = objeto(req.body);
      const sessao = await acesso.cadastrar({
        nome: textoLimitado(corpo.nome, "nome", 80),
        email: textoLimitado(corpo.email, "email", 200),
        telefone: textoLimitado(corpo.telefone, "telefone", 30),
        senha: lerSenha(corpo.senha),
      });
      res.status(201).json({ token: sessao.token, cliente: apresentar(sessao.cliente) });
    });

    this.rotas.post("/sessao", async (req, res) => {
      const corpo = objeto(req.body);
      const sessao = await acesso.entrar(
        textoLimitado(corpo.email, "email", 200),
        lerSenha(corpo.senha),
      );
      res.json({ token: sessao.token, cliente: apresentar(sessao.cliente) });
    });

    this.rotas.get("/sessao", async (req, res) => {
      res.json(apresentar(await acesso.atual(lerToken(req.header("authorization")))));
    });

    this.rotas.delete("/sessao", async (req, res) => {
      await acesso.sair(lerToken(req.header("authorization")));
      res.sendStatus(204);
    });
  }
}
