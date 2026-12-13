import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { criarApp } from "../src/app.js";
import { criarPrisma } from "../src/infrastructure/database/prisma.js";

// Os testes e a apresentação usam o mesmo esquema da API, em um arquivo descartável.
export async function iniciarAmbienteTemporario() {
  const pasta = mkdtempSync(join(tmpdir(), "locadora-"));
  const url = `file:${join(pasta, "locadora.db").replaceAll("\\", "/")}`;
  const prisma = criarPrisma(url);
  let servidor: Server | undefined;

  async function encerrar() {
    if (servidor?.listening) {
      servidor.close();
      await once(servidor, "close");
    }
    await prisma.$disconnect();
    rmSync(pasta, { recursive: true, force: true });
  }

  try {
    const env = { ...process.env, DATABASE_URL: url };
    const cli = createRequire(import.meta.url).resolve("prisma/build/index.js");
    await prisma.$connect();
    execFileSync(process.execPath, [cli, "migrate", "deploy"], { env, stdio: "pipe" });
    execFileSync(process.execPath, ["--import", "tsx", "prisma/seed.ts"], { env, stdio: "pipe" });

    servidor = criarApp(prisma).listen(0, "127.0.0.1");
    await once(servidor, "listening");
    const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    return { prisma, base, encerrar };
  } catch (erro) {
    await encerrar();
    throw erro;
  }
}
