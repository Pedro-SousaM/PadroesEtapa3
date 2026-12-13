import type { Prisma, PrismaClient } from "../../../generated/prisma/client.js";
import { ConstrutorDeConsole } from "../../../domain/entities/console.js";
import { ErroDeDominio } from "../../../domain/erro-de-dominio.js";
import type {
  OperacoesDeConsole,
  RepositorioDeConsole,
  UsoBruto,
} from "../../../application/ports/output/repositorio-de-console.js";

const inclusao = {
  acessorios: { orderBy: { id: "asc" as const } },
  usos: { where: { fim: null }, select: { id: true } },
};

const usoComConsole = {
  console: { include: { acessorios: { orderBy: { id: "asc" as const } } } },
};

export class RepositorioDeConsolePrisma implements RepositorioDeConsole {
  constructor(private readonly prisma: PrismaClient) {}

  async listar() {
    const consoles = await this.prisma.console.findMany({ include: inclusao, orderBy: { id: "asc" } });
    return consoles.map((aparelho) => {
      const montado = montar(aparelho);
      return {
        id: montado.id,
        nome: montado.nome,
        precoHoraCentavos: montado.precoHoraCentavos,
        acessorios: montado.acessorios.map((item) => item.nome),
        ocupado: aparelho.usos.length > 0,
      };
    });
  }

  executar<T>(acao: (db: OperacoesDeConsole) => Promise<T>) {
    return this.prisma.$transaction((tx) => acao(new OperacoesPrisma(tx)));
  }
}

type ConsolePersistido = {
  id: number;
  nome: string;
  precoHoraCentavos: number;
  acessorios: { nome: string }[];
};

function montar(aparelho: ConsolePersistido) {
  return aparelho.acessorios.reduce(
    (construtor, item) => construtor.comAcessorio(item.nome),
    new ConstrutorDeConsole().chamado(aparelho.nome).cobrando(aparelho.precoHoraCentavos),
  ).construir(aparelho.id);
}

class OperacoesPrisma implements OperacoesDeConsole {
  constructor(private readonly db: Prisma.TransactionClient) {}

  async clienteExiste(id: number) {
    return (await this.db.cliente.count({ where: { id } })) > 0;
  }

  async buscar(id: number) {
    const aparelho = await this.db.console.findUnique({
      where: { id },
      include: { acessorios: { orderBy: { id: "asc" } } },
    });
    return aparelho && montar(aparelho);
  }

  async clienteEmUso(clienteId: number) {
    return (await this.db.usoConsole.count({ where: { clienteId, fim: null } })) > 0;
  }

  async consoleEmUso(consoleId: number) {
    return (await this.db.usoConsole.count({ where: { consoleId, fim: null } })) > 0;
  }

  async abrir(clienteId: number, consoleId: number, inicio: Date, precoHoraCentavos: number) {
    try {
      const uso = await this.db.usoConsole.create({
        data: { clienteId, consoleId, inicio, precoHoraCentavos },
        include: usoComConsole,
      });
      return apresentar(uso);
    } catch (erro) {
      const mensagem = ocupacao(erro);
      if (mensagem) throw new ErroDeDominio(mensagem);
      throw erro;
    }
  }

  async usoAberto(id: number, clienteId: number) {
    const uso = await this.db.usoConsole.findFirst({
      where: { id, clienteId, fim: null },
      include: usoComConsole,
    });
    return uso && apresentar(uso);
  }

  async fechar(id: number, fim: Date, horas: number) {
    const uso = await this.db.usoConsole.update({
      where: { id },
      data: { fim, horas },
      include: usoComConsole,
    });
    return apresentar(uso);
  }

  async usosDe(clienteId: number) {
    const usos = await this.db.usoConsole.findMany({
      where: { clienteId },
      include: usoComConsole,
      orderBy: { inicio: "desc" },
    });
    return usos.map(apresentar);
  }
}

function apresentar(uso: {
  id: number;
  consoleId: number;
  inicio: Date;
  fim: Date | null;
  horas: number | null;
  precoHoraCentavos: number;
  console: ConsolePersistido;
}): UsoBruto {
  const aparelho = montar(uso.console);
  return {
    id: uso.id,
    consoleId: uso.consoleId,
    nome: aparelho.nome,
    acessorios: aparelho.acessorios.map((item) => item.nome),
    inicio: uso.inicio,
    fim: uso.fim,
    horas: uso.horas,
    precoHoraCentavos: uso.precoHoraCentavos,
  };
}

function ocupacao(erro: unknown) {
  if (typeof erro !== "object" || erro === null || !("code" in erro) || erro.code !== "P2002") {
    return null;
  }
  const texto = JSON.stringify("meta" in erro ? erro.meta : "");
  return texto.includes("cliente")
    ? "Você já está usando um console."
    : "Este console está em uso.";
}
