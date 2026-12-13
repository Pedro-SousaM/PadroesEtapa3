import { UsoDeConsole } from "../../domain/entities/console.js";
import { ErroDeDominio } from "../../domain/erro-de-dominio.js";
import { NaoEncontrado } from "../nao-encontrado.js";
import type { ConsoleService } from "../ports/input/console-service.js";
import type {
  RepositorioDeConsole,
  ResumoUso,
  UsoBruto,
} from "../ports/output/repositorio-de-console.js";

function comCusto(uso: UsoBruto): ResumoUso {
  const calculo = new UsoDeConsole(uso.inicio, uso.precoHoraCentavos, uso.fim, uso.horas);
  return { ...uso, custoCentavos: calculo.custoCentavos };
}

export class ServicoDeConsole implements ConsoleService {
  constructor(
    private readonly repositorio: RepositorioDeConsole,
    private readonly relogio = () => new Date(),
  ) {}

  listar() {
    return this.repositorio.listar();
  }

  usosDe(clienteId: number) {
    return this.repositorio.executar(async (db) => {
      if (!(await db.clienteExiste(clienteId))) throw new NaoEncontrado("Cliente não encontrado.");
      return (await db.usosDe(clienteId)).map(comCusto);
    });
  }

  iniciar(clienteId: number, consoleId: number) {
    return this.repositorio.executar(async (db) => {
      if (!(await db.clienteExiste(clienteId))) throw new NaoEncontrado("Cliente não encontrado.");
      const aparelho = await db.buscar(consoleId);
      if (!aparelho) throw new NaoEncontrado("Console não encontrado.");
      if (await db.clienteEmUso(clienteId)) throw new ErroDeDominio("Você já está usando um console.");
      if (await db.consoleEmUso(consoleId)) throw new ErroDeDominio("Este console está em uso.");
      const inicio = this.relogio();
      new UsoDeConsole(inicio, aparelho.precoHoraCentavos);
      return comCusto(await db.abrir(clienteId, consoleId, inicio, aparelho.precoHoraCentavos));
    });
  }

  encerrar(clienteId: number, usoId: number) {
    return this.repositorio.executar(async (db) => {
      const uso = await db.usoAberto(usoId, clienteId);
      if (!uso) throw new NaoEncontrado("Uso ativo não encontrado.");
      const fim = this.relogio();
      const { horas } = new UsoDeConsole(uso.inicio, uso.precoHoraCentavos).encerrar(fim);
      return comCusto(await db.fechar(usoId, fim, horas));
    });
  }
}
