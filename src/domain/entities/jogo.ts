import { ErroDeDominio } from "../erro-de-dominio.js";
import type { Plataforma } from "./plataforma.js";

export interface JogoPlataforma {
  readonly plataforma: Plataforma;
  readonly precoDiarioCentavos: number;
}

export class Jogo {
  constructor(
    readonly id: number,
    readonly titulo: string,
    readonly plataformas: readonly JogoPlataforma[],
  ) {}

  precoDiarioPara(plataformaId: number): number {
    const oferta = this.plataformas.find(({ plataforma }) => plataforma.id === plataformaId);
    if (!oferta) {
      throw new ErroDeDominio(`O jogo "${this.titulo}" não está disponível nessa plataforma.`);
    }
    return oferta.precoDiarioCentavos;
  }
}
