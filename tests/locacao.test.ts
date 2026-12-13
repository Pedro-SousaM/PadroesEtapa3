import { describe, expect, it } from "vitest";
import { Cliente } from "../src/domain/entities/cliente.js";
import { Jogo } from "../src/domain/entities/jogo.js";
import { Locacao } from "../src/domain/entities/locacao.js";
import { Plataforma } from "../src/domain/entities/plataforma.js";
import { ErroDeDominio } from "../src/domain/erro-de-dominio.js";

const cliente = new Cliente(1, "Ana", "ana@example.com", "98900000001");
const xbox = new Plataforma(1, "Xbox");
const pc = new Plataforma(2, "PC");
const corrida = new Jogo(1, "Corrida", [
  { plataforma: xbox, precoDiarioCentavos: 750 },
  { plataforma: pc, precoDiarioCentavos: 500 },
]);
const aventura = new Jogo(2, "Aventura", [{ plataforma: pc, precoDiarioCentavos: 325 }]);

describe("Locacao", () => {
  it("começa sem cobranças", () => {
    expect(new Locacao(cliente).calcularCustoTotal()).toBe(0);
  });

  it("usa a diária da plataforma escolhida para o mesmo jogo", () => {
    const locacao = new Locacao(cliente);
    const noXbox = locacao.adicionarJogo(corrida, xbox.id, 2);
    const noPC = locacao.adicionarJogo(corrida, pc.id, 2);
    expect(noXbox.subtotalCentavos).toBe(1500);
    expect(noPC.subtotalCentavos).toBe(1000);
    expect(locacao.calcularCustoTotal()).toBe(2500);
  });

  it("soma itens com prazos e quantidades diferentes, em centavos", () => {
    const locacao = new Locacao(cliente);
    locacao.adicionarJogo(corrida, xbox.id, 2);
    locacao.adicionarJogo(aventura, pc.id, 5, 2);
    expect(locacao.itens[0].quantidade).toBe(1);
    expect(locacao.itens[1].subtotalCentavos).toBe(3250);
    expect(locacao.calcularCustoTotal()).toBe(4750);
  });

  it("preserva os itens válidos ao rejeitar uma plataforma indisponível", () => {
    const locacao = new Locacao(cliente);
    locacao.adicionarJogo(corrida, xbox.id, 2);
    expect(() => locacao.adicionarJogo(aventura, xbox.id, 1)).toThrow(ErroDeDominio);
    expect(locacao.itens).toHaveLength(1);
    expect(locacao.calcularCustoTotal()).toBe(1500);
  });

  it.each([0, -1, 1.5, Number.NaN, Infinity])("rejeita dias ou quantidade iguais a %s", (valor) => {
    const locacao = new Locacao(cliente);
    expect(() => locacao.adicionarJogo(corrida, pc.id, valor)).toThrow(/dias/);
    expect(() => locacao.adicionarJogo(corrida, pc.id, 1, valor)).toThrow(/quantidade/);
    expect(locacao.itens).toHaveLength(0);
  });

  it("rejeita diárias negativas e valores que perderiam precisão", () => {
    const locacao = new Locacao(cliente);
    const invalido = new Jogo(3, "Jogo", [{ plataforma: pc, precoDiarioCentavos: -10 }]);
    expect(() => locacao.adicionarJogo(invalido, pc.id, 1)).toThrow(/diária/);
    expect(() => locacao.adicionarJogo(corrida, pc.id, 1_000_000_000, 1_000_000)).toThrow(
      /precisão/,
    );
    expect(locacao.itens).toHaveLength(0);
  });
});
