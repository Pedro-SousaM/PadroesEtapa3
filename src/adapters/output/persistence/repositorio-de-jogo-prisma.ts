import type { RepositorioDeJogo } from "../../../application/ports/output/repositorio-de-jogo.js";
import { Jogo } from "../../../domain/entities/jogo.js";
import { Plataforma } from "../../../domain/entities/plataforma.js";
import type { Prisma, PrismaClient } from "../../../generated/prisma/client.js";

const incluirPlataformas = {
  plataformas: { include: { plataforma: true }, orderBy: { plataformaId: "asc" } },
} satisfies Prisma.JogoInclude;

type RegistroJogo = Prisma.JogoGetPayload<{ include: typeof incluirPlataformas }>;

function mapearJogo(registro: RegistroJogo): Jogo {
  const plataformas = registro.plataformas.map(({ plataforma, precoDiarioCentavos }) => ({
    plataforma: new Plataforma(plataforma.id, plataforma.nome),
    precoDiarioCentavos,
  }));
  return new Jogo(registro.id, registro.titulo, plataformas);
}

export class RepositorioDeJogoPrisma implements RepositorioDeJogo {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarPorId(id: number) {
    const jogo = await this.prisma.jogo.findUnique({ where: { id }, include: incluirPlataformas });
    return jogo && mapearJogo(jogo);
  }

  async listar() {
    const jogos = await this.prisma.jogo.findMany({
      include: incluirPlataformas,
      orderBy: { id: "asc" },
    });
    return jogos.map(mapearJogo);
  }
}
