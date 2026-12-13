import type { DadosItem } from "../../application/ports/input/locacao-service.js";

export class RequisicaoInvalida extends Error {}

export function objeto(valor: unknown): Record<string, unknown> {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    throw new RequisicaoInvalida("Envie um objeto JSON.");
  }
  return valor as Record<string, unknown>;
}

export function inteiroPositivo(valor: unknown, campo: string): number {
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 1 || valor > 2_147_483_647) {
    throw new RequisicaoInvalida(`O campo ${campo} deve ser um inteiro positivo de até 32 bits.`);
  }
  return valor;
}

export function textoLimitado(valor: unknown, campo: string, maximo: number): string {
  if (typeof valor !== "string" || valor.length > maximo) {
    throw new RequisicaoInvalida(`O campo ${campo} é inválido.`);
  }
  return valor;
}

export function lerId(id: string): number {
  if (!/^\d+$/.test(id)) throw new RequisicaoInvalida("Identificador inválido.");
  return inteiroPositivo(Number(id), "id");
}

export function lerItem(valor: unknown): DadosItem {
  const { jogoId, plataformaId, dias, quantidade } = objeto(valor);
  return {
    jogoId: inteiroPositivo(jogoId, "jogoId"),
    plataformaId: inteiroPositivo(plataformaId, "plataformaId"),
    dias: inteiroPositivo(dias, "dias"),
    quantidade: quantidade === undefined ? undefined : inteiroPositivo(quantidade, "quantidade"),
  };
}

export function lerLocacao(valor: unknown) {
  const { clienteId, itens = [] } = objeto(valor);
  if (!Array.isArray(itens)) throw new RequisicaoInvalida("O campo itens deve ser uma lista.");
  return { clienteId: inteiroPositivo(clienteId, "clienteId"), itens: itens.map(lerItem) };
}
