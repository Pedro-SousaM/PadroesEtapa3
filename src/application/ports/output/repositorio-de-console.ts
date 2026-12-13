import type { Console } from "../../../domain/entities/console.js";

export interface ResumoConsole {
  id: number;
  nome: string;
  precoHoraCentavos: number;
  acessorios: string[];
  ocupado: boolean;
}

export interface UsoBruto {
  id: number;
  consoleId: number;
  nome: string;
  acessorios: string[];
  inicio: Date;
  fim: Date | null;
  horas: number | null;
  precoHoraCentavos: number;
}

export interface ResumoUso extends UsoBruto {
  custoCentavos: number | null;
}

export interface OperacoesDeConsole {
  clienteExiste(id: number): Promise<boolean>;
  buscar(id: number): Promise<Console | null>;
  clienteEmUso(clienteId: number): Promise<boolean>;
  consoleEmUso(consoleId: number): Promise<boolean>;
  abrir(
    clienteId: number,
    consoleId: number,
    inicio: Date,
    precoHoraCentavos: number,
  ): Promise<UsoBruto>;
  usoAberto(id: number, clienteId: number): Promise<UsoBruto | null>;
  fechar(id: number, fim: Date, horas: number): Promise<UsoBruto>;
  usosDe(clienteId: number): Promise<UsoBruto[]>;
}

export interface RepositorioDeConsole {
  listar(): Promise<ResumoConsole[]>;
  executar<T>(acao: (db: OperacoesDeConsole) => Promise<T>): Promise<T>;
}
