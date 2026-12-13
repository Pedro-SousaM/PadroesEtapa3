import { ErroDeDominio } from "./erro-de-dominio.js";

export interface Cadastro {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
}

export function validarCadastro(dados: Cadastro): Cadastro {
  const nome = dados.nome.trim();
  const email = dados.email.trim().toLowerCase();
  const telefone = dados.telefone.replace(/\D/g, "");
  if (nome.length < 2 || nome.length > 80) throw new ErroDeDominio("Informe o nome completo.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    throw new ErroDeDominio("E-mail inválido.");
  }
  if (telefone.length < 8 || telefone.length > 15) throw new ErroDeDominio("Telefone inválido.");
  if (dados.senha.length < 6 || dados.senha.length > 72) {
    throw new ErroDeDominio("A senha deve ter de 6 a 72 caracteres.");
  }
  return { nome, email, telefone, senha: dados.senha };
}
