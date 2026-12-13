import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { CofreDeSenha } from "../../application/ports/output/cofre-de-senha.js";

const TAMANHO = 64;

export class CofreScrypt implements CofreDeSenha {
  private readonly saltFicticio = randomBytes(16);

  async gerar(senha: string) {
    const salt = randomBytes(16);
    return `scrypt:${salt.toString("hex")}:${scryptSync(senha, salt, TAMANHO).toString("hex")}`;
  }

  async confere(senha: string, armazenada: string) {
    const [algoritmo, saltHex, hashHex] = armazenada.split(":");
    const valido = algoritmo === "scrypt" && Boolean(saltHex) && Boolean(hashHex);
    const salt = valido && saltHex ? Buffer.from(saltHex, "hex") : this.saltFicticio;
    const esperado = valido && hashHex ? Buffer.from(hashHex, "hex") : Buffer.alloc(TAMANHO);
    const atual = scryptSync(senha, salt, TAMANHO);
    const bate = atual.length === esperado.length && timingSafeEqual(atual, esperado);
    return valido && bate;
  }
}
