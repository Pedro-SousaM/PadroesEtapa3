import { Router } from "express";
import type { ConsoleService } from "../../application/ports/input/console-service.js";
import type { ResumoUso } from "../../application/ports/output/repositorio-de-console.js";
import { inteiroPositivo, lerId, objeto } from "./validacao.js";

function apresentar(uso: ResumoUso) {
  return {
    ...uso,
    inicio: uso.inicio.toISOString(),
    fim: uso.fim ? uso.fim.toISOString() : null,
  };
}

export class ConsoleController {
  readonly rotas = Router();

  constructor(servico: ConsoleService) {
    this.rotas.get("/consoles", async (_req, res) => {
      res.json(await servico.listar());
    });

    this.rotas.get("/clientes/:id/usos", async (req, res) => {
      res.json((await servico.usosDe(lerId(req.params.id))).map(apresentar));
    });

    this.rotas.post("/usos", async (req, res) => {
      const { clienteId, consoleId } = objeto(req.body);
      const uso = await servico.iniciar(
        inteiroPositivo(clienteId, "clienteId"),
        inteiroPositivo(consoleId, "consoleId"),
      );
      res.status(201).json(apresentar(uso));
    });

    this.rotas.post("/usos/:id/encerramento", async (req, res) => {
      const clienteId = inteiroPositivo(objeto(req.body).clienteId, "clienteId");
      res.json(apresentar(await servico.encerrar(clienteId, lerId(req.params.id))));
    });
  }
}
