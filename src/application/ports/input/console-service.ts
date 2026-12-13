import type { ResumoConsole, ResumoUso } from "../output/repositorio-de-console.js";

export interface ConsoleService {
  listar(): Promise<ResumoConsole[]>;
  usosDe(clienteId: number): Promise<ResumoUso[]>;
  iniciar(clienteId: number, consoleId: number): Promise<ResumoUso>;
  encerrar(clienteId: number, usoId: number): Promise<ResumoUso>;
}
