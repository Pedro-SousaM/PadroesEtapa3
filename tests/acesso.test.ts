import { describe, expect, it } from "vitest";
import { CofreScrypt } from "../src/adapters/output/cofre-scrypt.js";
import { validarCadastro } from "../src/domain/cadastro.js";
import { ErroDeDominio } from "../src/domain/erro-de-dominio.js";

describe("Senha do cliente", () => {
  it("confere a senha guardada e rejeita outra", async () => {
    const cofre = new CofreScrypt();
    const hash = await cofre.gerar("ana12345");
    expect(await cofre.confere("ana12345", hash)).toBe(true);
    expect(await cofre.confere("outra-senha", hash)).toBe(false);
    expect(await cofre.confere("ana12345", "")).toBe(false);
  });

  it("normaliza o cadastro e exige senha utilizável", () => {
    expect(
      validarCadastro({
        nome: "  Carla Dias ",
        email: "Carla@Example.com",
        telefone: "(98) 98888-0003",
        senha: "carla123",
      }),
    ).toEqual({
      nome: "Carla Dias",
      email: "carla@example.com",
      telefone: "98988880003",
      senha: "carla123",
    });
    expect(() =>
      validarCadastro({ nome: "Ana", email: "ana@example.com", telefone: "98900000001", senha: "curta" }),
    ).toThrow(ErroDeDominio);
  });
});
