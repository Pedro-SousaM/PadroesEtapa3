import type { Jogo } from "../../../domain/entities/jogo.js";

export interface RepositorioDeJogo {
  buscarPorId(id: number): Promise<Jogo | null>;
  listar(): Promise<Jogo[]>;
}
