import { describe, expect, it } from "vitest";
import {
  ConstrutorDeConsole,
  HORA_MS,
  horasCobradas,
  UsoDeConsole,
} from "../src/domain/entities/console.js";
import { ErroDeDominio } from "../src/domain/erro-de-dominio.js";

const inicio = new Date("2026-06-01T15:00:00Z");

describe("Console no salão", () => {
  it("monta o aparelho com acessórios e preço por hora", () => {
    const aparelho = new ConstrutorDeConsole()
      .chamado("  Xbox Series ")
      .cobrando(1500)
      .comAcessorio("Controle")
      .comAcessorio(" Headset ")
      .construir(1);
    expect(aparelho.nome).toBe("Xbox Series");
    expect(aparelho.acessorios.map((item) => item.nome)).toEqual(["Controle", "Headset"]);
    expect(() => new ConstrutorDeConsole().chamado("Xbox").cobrando(1500).construir()).toThrow(
      ErroDeDominio,
    );
    expect(() =>
      new ConstrutorDeConsole().chamado("Xbox").cobrando(1500).comAcessorio("Controle").comAcessorio("controle"),
    ).toThrow(ErroDeDominio);
  });

  it("cobra a hora cheia e cada fração seguinte", () => {
    expect(horasCobradas(inicio, inicio)).toBe(1);
    expect(horasCobradas(inicio, new Date(inicio.getTime() + HORA_MS))).toBe(1);
    expect(horasCobradas(inicio, new Date(inicio.getTime() + HORA_MS + 1))).toBe(2);
    const uso = new UsoDeConsole(inicio, 1500);
    expect(uso.encerrar(new Date(inicio.getTime() + 1))).toMatchObject({
      horas: 1,
      custoCentavos: 1500,
    });
    expect(uso.encerrar(new Date(inicio.getTime() + HORA_MS + 1)).custoCentavos).toBe(3000);
    expect(() => uso.encerrar(new Date(inicio.getTime() - 1))).toThrow(ErroDeDominio);
  });
});
