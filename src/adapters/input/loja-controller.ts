import { Router } from "express";
import type { LojaService } from "../../application/ports/input/loja-service.js";
import { Avaliacao } from "../../domain/entities/loja.js";
import { inteiroPositivo, lerId, lerLocacao, objeto, RequisicaoInvalida } from "./validacao.js";

function lerInteresse(body: unknown) {
  const { clienteId, jogoId, plataformaId } = objeto(body);
  return {
    clienteId: inteiroPositivo(clienteId, "clienteId"),
    jogoId: inteiroPositivo(jogoId, "jogoId"),
    plataformaId: inteiroPositivo(plataformaId, "plataformaId"),
  };
}

function metodo(body: unknown) {
  const { metodo } = objeto(body);
  if (metodo !== "pix" && metodo !== "cartao" && metodo !== "recusar")
    throw new RequisicaoInvalida("Método de pagamento inválido.");
  return metodo;
}

export class LojaController {
  readonly rotas = Router();
  constructor(loja: LojaService, cotacaoUSD: number) {
    this.rotas.get("/clientes/:id/painel", async (req, res) => {
      res.json({ ...(await loja.painel(lerId(req.params.id))), cotacaoUSD });
    });
    this.rotas.post("/reservas", async (req, res) => {
      res.status(201).json(await loja.reservar(lerInteresse(req.body)));
    });
    this.rotas.delete("/clientes/:id/reservas/:reservaId", async (req, res) => {
      await loja.cancelar(lerId(req.params.id), lerId(req.params.reservaId));
      res.sendStatus(204);
    });
    this.rotas.post("/avisos", async (req, res) => {
      const { ativo } = objeto(req.body);
      if (typeof ativo !== "boolean")
        throw new RequisicaoInvalida("Informe se o aviso está ativo.");
      await loja.avisar(lerInteresse(req.body), ativo);
      res.sendStatus(204);
    });
    this.rotas.post("/checkout", async (req, res) => {
      const { clienteId, itens } = lerLocacao(req.body);
      res.status(201).json(await loja.pagar(clienteId, itens, metodo(req.body)));
    });
    this.rotas.post("/locacoes/:id/pagamentos", async (req, res) => {
      const clienteId = inteiroPositivo(objeto(req.body).clienteId, "clienteId");
      res.status(201).json(await loja.pagar(clienteId, lerId(req.params.id), metodo(req.body)));
    });
    this.rotas.post("/clientes/:id/itens/:itemId/devolucao", async (req, res) => {
      await loja.devolver(lerId(req.params.id), lerId(req.params.itemId));
      res.sendStatus(204);
    });
    this.rotas.post("/clientes/:id/notificacoes/lidas", async (req, res) => {
      await loja.marcarLidas(lerId(req.params.id));
      res.sendStatus(204);
    });
    this.rotas.post("/jogos/:id/avaliacoes", async (req, res) => {
      const { clienteId, nota, comentario = "" } = objeto(req.body);
      if (typeof comentario !== "string" || typeof nota !== "number")
        throw new RequisicaoInvalida("Avaliação inválida.");
      const avaliacao = new Avaliacao(
        inteiroPositivo(clienteId, "clienteId"),
        lerId(req.params.id),
        nota,
        comentario,
      );
      await loja.avaliar(avaliacao);
      res.status(201).json(avaliacao);
    });
    this.rotas.get("/jogos/:id/avaliacoes", async (req, res) => {
      res.json(await loja.listarAvaliacoes(lerId(req.params.id)));
    });
    this.rotas.get("/jogos/:id/media", async (req, res) => {
      const avaliacoes = await loja.listarAvaliacoes(lerId(req.params.id));
      const quantidade = avaliacoes.length;
      res.json({
        quantidade,
        media: quantidade ? avaliacoes.reduce((s, a) => s + a.nota, 0) / quantidade : null,
      });
    });
  }
}
