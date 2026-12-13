import { randomBytes } from "node:crypto";
import type { PrismaClient } from "../../../generated/prisma/client.js";
import type {
  Credencial,
  NovoCliente,
  RepositorioDeAcesso,
} from "../../../application/ports/output/repositorio-de-acesso.js";
import { ErroDeDominio } from "../../../domain/erro-de-dominio.js";
import { camposCliente, mapearCliente } from "./repositorio-de-cliente-prisma.js";

export class RepositorioDeAcessoPrisma implements RepositorioDeAcesso {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarCredencial(email: string): Promise<Credencial | null> {
    const cliente = await this.prisma.cliente.findUnique({ where: { email } });
    return cliente && { cliente: mapearCliente(cliente), senhaHash: cliente.senhaHash };
  }

  async emailEmUso(email: string) {
    return (await this.prisma.cliente.count({ where: { email } })) > 0;
  }

  async criar(dados: NovoCliente, senhaHash: string) {
    try {
      const cliente = await this.prisma.cliente.create({
        data: { ...dados, senhaHash },
        select: camposCliente,
      });
      return mapearCliente(cliente);
    } catch (erro) {
      if (conflito(erro)) throw new ErroDeDominio("E-mail já cadastrado.");
      throw erro;
    }
  }

  async abrirSessao(clienteId: number) {
    const token = randomBytes(32).toString("hex");
    await this.prisma.sessao.create({ data: { token, clienteId } });
    return token;
  }

  async clienteDaSessao(token: string) {
    const sessao = await this.prisma.sessao.findUnique({
      where: { token },
      include: { cliente: { select: camposCliente } },
    });
    return sessao && mapearCliente(sessao.cliente);
  }

  async encerrarSessao(token: string) {
    await this.prisma.sessao.deleteMany({ where: { token } });
  }
}

function conflito(erro: unknown) {
  return typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002";
}
