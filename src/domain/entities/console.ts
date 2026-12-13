import { ErroDeDominio } from "../erro-de-dominio.js";

export const HORA_MS = 3_600_000;

export class Acessorio {
  readonly nome: string;

  constructor(nome: string) {
    this.nome = nome.trim();
    if (!this.nome || this.nome.length > 40) throw new ErroDeDominio("Informe o acessório.");
  }
}

export class Console {
  constructor(
    readonly id: number,
    readonly nome: string,
    readonly precoHoraCentavos: number,
    readonly acessorios: readonly Acessorio[],
  ) {
    if (!Number.isInteger(id) || id < 0) throw new ErroDeDominio("Console inválido.");
    if (!nome.trim() || nome.trim().length > 40) throw new ErroDeDominio("Informe o nome do console.");
    if (!Number.isSafeInteger(precoHoraCentavos) || precoHoraCentavos < 0) {
      throw new ErroDeDominio("O preço por hora deve ser um valor não negativo em centavos.");
    }
    if (!acessorios.length) throw new ErroDeDominio("O console precisa de ao menos um acessório.");
  }
}

// Monta nome, preço e acessórios antes de o console receber um id persistido.
export class ConstrutorDeConsole {
  private nome = "";
  private precoHoraCentavos = 0;
  private precoDefinido = false;
  private readonly acessorios: Acessorio[] = [];

  chamado(nome: string) {
    this.nome = nome;
    return this;
  }

  cobrando(precoHoraCentavos: number) {
    this.precoHoraCentavos = precoHoraCentavos;
    this.precoDefinido = true;
    return this;
  }

  comAcessorio(nome: string) {
    const acessorio = new Acessorio(nome);
    if (this.acessorios.some((item) => item.nome.toLowerCase() === acessorio.nome.toLowerCase())) {
      throw new ErroDeDominio("Acessório repetido.");
    }
    this.acessorios.push(acessorio);
    return this;
  }

  construir(id = 0) {
    if (!this.precoDefinido) throw new ErroDeDominio("Informe o preço por hora.");
    return new Console(id, this.nome.trim(), this.precoHoraCentavos, this.acessorios);
  }
}

// Qualquer fração de hora conta como uma hora cheia, e o mínimo cobrado é uma hora.
export function horasCobradas(inicio: Date, fim: Date) {
  const decorrido = fim.getTime() - inicio.getTime();
  if (!Number.isFinite(decorrido) || decorrido < 0) {
    throw new ErroDeDominio("O encerramento não pode ser anterior ao início.");
  }
  return Math.max(1, Math.ceil(decorrido / HORA_MS));
}

export class UsoDeConsole {
  constructor(
    readonly inicio: Date,
    readonly precoHoraCentavos: number,
    readonly fim: Date | null = null,
    readonly horas: number | null = null,
  ) {
    if (!Number.isSafeInteger(precoHoraCentavos) || precoHoraCentavos < 0) {
      throw new ErroDeDominio("O preço por hora deve ser um valor não negativo em centavos.");
    }
  }

  get custoCentavos() {
    return this.horas === null ? null : this.horas * this.precoHoraCentavos;
  }

  encerrar(fim: Date) {
    if (this.fim) throw new ErroDeDominio("Este uso já foi encerrado.");
    const horas = horasCobradas(this.inicio, fim);
    const custoCentavos = horas * this.precoHoraCentavos;
    if (!Number.isSafeInteger(custoCentavos)) {
      throw new ErroDeDominio("O total ultrapassa o limite de precisão.");
    }
    return { horas, custoCentavos, fim };
  }
}
