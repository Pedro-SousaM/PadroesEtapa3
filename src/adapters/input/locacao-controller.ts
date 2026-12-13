import { Router } from "express";
import type { LocacaoService } from "../../application/ports/input/locacao-service.js";
import type { Locacao } from "../../domain/entities/locacao.js";
import { lerId, lerItem, lerLocacao } from "./validacao.js";

function apresentarLocacao(locacao: Locacao) {
  return {
    id: locacao.id,
    clienteId: locacao.cliente.id,
    data: locacao.data.toISOString(),
    itens: locacao.itens.map((item) => ({
      jogoId: item.jogoId,
      plataformaId: item.plataformaId,
      dias: item.dias,
      quantidade: item.quantidade,
      precoDiarioCentavos: item.precoDiarioCentavos,
      subtotalCentavos: item.subtotalCentavos,
    })),
    totalCentavos: locacao.calcularCustoTotal(),
  };
}

export class LocacaoController {
  readonly rotas = Router();

  constructor(servico: LocacaoService) {
    this.rotas.get("/clientes", async (_req, res) => {
      const clientes = await servico.listarClientes();
      res.json(clientes.map(({ id, nome }) => ({ id, nome })));
    });

    this.rotas.get("/jogos", async (_req, res) => {
      const jogos = await servico.listarJogos();
      res.json(
        jogos.map(({ id, titulo, plataformas }) => ({
          id,
          titulo,
          plataformas: plataformas.map(({ plataforma, precoDiarioCentavos }) => ({
            id: plataforma.id,
            nome: plataforma.nome,
            precoDiarioCentavos,
          })),
        })),
      );
    });

    this.rotas.post("/locacoes", async (req, res) => {
      const { clienteId, itens } = lerLocacao(req.body);
      const locacao = await servico.criarLocacao(clienteId, itens);
      res.status(201).location(`/locacoes/${locacao.id}`).json(apresentarLocacao(locacao));
    });

    this.rotas.post("/locacoes/:id/jogos", async (req, res) => {
      const locacao = await servico.adicionarJogoALocacao(lerId(req.params.id), lerItem(req.body));
      res.status(201).json(apresentarLocacao(locacao));
    });

    this.rotas.get("/locacoes", async (_req, res) => {
      const locacoes = await servico.listarLocacoes();
      res.json(locacoes.map(apresentarLocacao));
    });

    this.rotas.get("/locacoes/:id", async (req, res) => {
      const locacao = await servico.buscarLocacao(lerId(req.params.id));
      res.json(apresentarLocacao(locacao));
    });

    this.rotas.get("/locacoes/:id/total", async (req, res) => {
      const locacaoId = lerId(req.params.id);
      const totalCentavos = await servico.calcularCustoTotal(locacaoId);
      res.json({ locacaoId, totalCentavos });
    });
  }
}
