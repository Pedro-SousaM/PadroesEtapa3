export interface CofreDeSenha {
  gerar(senha: string): Promise<string>;
  confere(senha: string, hash: string): Promise<boolean>;
}
