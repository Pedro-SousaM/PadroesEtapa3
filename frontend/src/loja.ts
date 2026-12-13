import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Painel } from "../../src/application/ports/input/loja-service";
import type { Versao } from "../../src/domain/entities/loja";

type Json<T> = T extends Date ? string : T extends object ? { [P in keyof T]: Json<T[P]> } : T;
export type Conta = Json<Painel> & { cotacaoUSD: number };
export type Jogo = {
  id: number;
  titulo: string;
  plataformas: { id: number; nome: string; precoDiarioCentavos: number }[];
};
export type Linha = Versao & { dias: number; quantidade: number };
export type Cliente = { id: number; nome: string; email: string; telefone: string };
export type Aparelho = {
  id: number;
  nome: string;
  precoHoraCentavos: number;
  acessorios: string[];
  ocupado: boolean;
};
export type Uso = {
  id: number;
  consoleId: number;
  nome: string;
  acessorios: string[];
  inicio: string;
  fim: string | null;
  horas: number | null;
  precoHoraCentavos: number;
  custoCentavos: number | null;
};
export type Aba = "catalogo" | "locacoes" | "reservas" | "consoles";
export type Modal =
  | { tipo: "jogo"; id: number; plataforma?: number; avaliar?: boolean }
  | { tipo: "compartilhar"; texto: string }
  | { tipo: "devolver"; id: number }
  | { tipo: "carrinho" | "notificacoes" | "preferencias" | "conta" }
  | null;

export const capas: Record<number, number> = {
  1: 1551360,
  2: 413150,
  3: 367520,
  4: 1145360,
  5: 504230,
  6: 268910,
  7: 588650,
  8: 1057090,
};
export const capa = (id: number, hero = false) =>
  "/capas/" + capas[id] + (hero ? "-hero" : "") + ".jpg";

async function api<T>(
  rota: string,
  corpo?: unknown,
  method = corpo !== undefined ? "POST" : "GET",
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const resposta = await fetch(rota, {
    method,
    headers,
    body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
  });
  if (!resposta.ok) throw new Error((await resposta.json()).erro);
  return (resposta.status === 204 ? undefined : await resposta.json()) as T;
}

export const conversores = {
  BRL: (valor: number, _taxa: number) => valor,
  USD: (valor: number, taxa: number) => Math.round(valor / taxa),
};

function usePersistido<T>(chave: string, padrao: T) {
  const [valor, setValor] = useState<T>(
    () => JSON.parse(localStorage.getItem(chave) ?? "null") ?? padrao,
  );
  return [
    valor,
    (v: T) => {
      localStorage.setItem(chave, JSON.stringify(v));
      setValor(v);
    },
  ] as const;
}

const erros: Record<string, string> = {
  "Pagamento recusado.": "Payment declined.",
  "Estoque insuficiente.": "Not enough copies available.",
  "Você já reservou este jogo.": "You have already reserved this game.",
  "O jogo já está disponível.": "This game is already available.",
  "Reserva não encontrada.": "Reservation not found.",
  "Item ativo não encontrado.": "No active rental found.",
  "Alugue este jogo antes de avaliar.": "Rent this game before reviewing it.",
  "E-mail ou senha incorretos.": "Incorrect email or password.",
  "E-mail já cadastrado.": "This email is already registered.",
  "E-mail inválido.": "Invalid email.",
  "Telefone inválido.": "Invalid phone number.",
  "Informe o nome completo.": "Enter the full name.",
  "A senha deve ter de 6 a 72 caracteres.": "Use a password with 6 to 72 characters.",
  "Sessão inválida.": "Invalid session.",
  "Este console está em uso.": "This console is in use.",
  "Você já está usando um console.": "You are already using a console.",
  "Uso ativo não encontrado.": "No active session found.",
  "Console não encontrado.": "Console not found.",
};

export function mensagemErro(ingles: boolean, mensagem: string) {
  if (!ingles) return mensagem;
  return erros[mensagem] ?? "Could not complete this action. Try again.";
}

export function useDados() {
  const [ingles, setIngles] = usePersistido("playloop.en", false);
  const [moeda, setMoeda] = usePersistido<"BRL" | "USD">("playloop.moeda", "BRL");
  const [token, setToken] = useState<string | null>(() =>
    JSON.parse(localStorage.getItem("playloop.token") ?? "null"),
  );
  const [favoritos, setFavoritos] = usePersistido<Record<number, number[]>>(
    "playloop.favoritos",
    {},
  );
  const [catalogo, setCatalogo] = useState<Jogo[]>([]);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [consoles, setConsoles] = useState<Aparelho[]>([]);
  const [usos, setUsos] = useState<Uso[]>([]);
  const [pronto, setPronto] = useState(() => !JSON.parse(localStorage.getItem("playloop.token") ?? "null"));
  const [painel, setPainel] = useState<Conta>();
  const [aba, setAba] = useState<Aba>("catalogo");
  const [modal, setModal] = useState<Modal>(null);
  const [carrinho, setCarrinho] = useState<Linha[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const t = (pt: string, en: string) => (ingles ? en : pt);
  const locale = t("pt-BR", "en-US");
  const dinheiro = (n: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: moeda }).format(
      conversores[moeda](n, painel?.cotacaoUSD ?? 5) / 100,
    );
  const data = (s: string) =>
    new Date(s).toLocaleString(locale, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  const clienteId = cliente?.id ?? 0;
  const jogo = (id: number) => catalogo.find((j) => j.id === id)!;
  const plataforma = (item: Versao) =>
    jogo(item.jogoId).plataformas.find((p) => p.id === item.plataformaId)!;
  const versao = (v: Versao) => (e: Versao) =>
    e.jogoId === v.jogoId && e.plataformaId === v.plataformaId;
  const reserva = (v: Versao) => painel?.reservas.find(versao(v));
  const estoque = (v: Versao) =>
    (painel?.estoque.find(versao(v))?.disponiveis ?? 0) + (reserva(v) ? 1 : 0);
  const unidades = (v: Versao) =>
    estoque(v) - carrinho.filter(versao(v)).reduce((n, i) => n + i.quantidade, 0);
  const meusFavoritos = favoritos[clienteId] ?? [];
  function favoritar(id: number) {
    setFavoritos({
      ...favoritos,
      [clienteId]: meusFavoritos.includes(id)
        ? meusFavoritos.filter((x) => x !== id)
        : [...meusFavoritos, id],
    });
  }
  const versaoConsulta = useRef(0);
  const atualizar = useCallback(async () => {
    if (!clienteId) return;
    const id = ++versaoConsulta.current;
    try {
      const [dados, aparelhos, historico] = await Promise.all([
        api<Conta>("/clientes/" + clienteId + "/painel"),
        api<Aparelho[]>("/consoles"),
        api<Uso[]>("/clientes/" + clienteId + "/usos"),
      ]);
      if (id === versaoConsulta.current) {
        setPainel(dados);
        setConsoles(aparelhos);
        setUsos(historico);
        setErro((anterior) => (anterior === "offline" ? "" : anterior));
      }
    } catch {
      if (id === versaoConsulta.current) setErro("offline");
    }
  }, [clienteId]);
  function definirToken(valor: string | null) {
    if (valor) localStorage.setItem("playloop.token", JSON.stringify(valor));
    else localStorage.removeItem("playloop.token");
    setToken(valor);
  }
  useEffect(() => {
    if (!token) {
      setCliente(null);
      setPronto(true);
      return;
    }
    let ativo = true;
    setPronto(false);
    api<Cliente>("/sessao", undefined, "GET", token)
      .then((atual) => {
        if (ativo) setCliente(atual);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        if (e instanceof TypeError) setErro("offline");
        localStorage.removeItem("playloop.token");
        setToken(null);
        setCliente(null);
      })
      .finally(() => {
        if (ativo) setPronto(true);
      });
    return () => {
      ativo = false;
    };
  }, [token]);
  useEffect(() => {
    if (!clienteId) return;
    api<Jogo[]>("/jogos")
      .then(setCatalogo)
      .catch(() => setErro("offline"));
  }, [clienteId]);
  useEffect(() => {
    if (!clienteId) return;
    void atualizar();
    const timer = setInterval(atualizar, 15_000);
    window.addEventListener("focus", atualizar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", atualizar);
    };
  }, [atualizar, clienteId]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    if (aviso) {
      const id = setTimeout(() => setAviso(""), 4000);
      return () => clearTimeout(id);
    }
  }, [aviso]);
  function abrir(m: Modal) {
    if (!ocupado) {
      setErro("");
      setModal(m);
    }
  }
  function ir(a: Aba) {
    setAba(a);
    abrir(null);
    window.scrollTo(0, 0);
  }
  function limparConta() {
    setPainel(undefined);
    setConsoles([]);
    setUsos([]);
    setCarrinho([]);
    setAviso("");
    setErro("");
    setModal(null);
    setAba("catalogo");
  }
  function assumir(novoToken: string) {
    limparConta();
    setPronto(false);
    setCliente(null);
    definirToken(novoToken);
  }
  async function entrar(email: string, senha: string) {
    const sessao = await api<{ token: string }>("/sessao", { email, senha });
    assumir(sessao.token);
  }
  async function cadastrar(dados: { nome: string; email: string; telefone: string; senha: string }) {
    const sessao = await api<{ token: string }>("/cadastro", dados);
    assumir(sessao.token);
  }
  function sair() {
    if (token) void api("/sessao", undefined, "DELETE", token).catch(() => undefined);
    limparConta();
    definirToken(null);
    setCliente(null);
    setPronto(true);
  }
  async function executar(
    rota: string,
    corpo: object | undefined,
    mensagem: string,
    depois?: () => void,
    method?: string,
  ) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      await api(rota, corpo, method);
      setModal(null);
      setAviso(mensagem);
      depois?.();
    } catch (e) {
      const msg = (e as Error).message;
      setErro(mensagemErro(ingles, msg));
    } finally {
      await atualizar();
      setOcupado(false);
    }
  }
  const falha =
    erro === "offline"
      ? t(
          "Não foi possível acessar a loja. Verifique o servidor e tente novamente.",
          "Could not reach the store. Check your connection and retry.",
        )
      : erro;
  return {
    t,
    ingles,
    setIngles,
    moeda,
    setMoeda,
    dinheiro,
    data,
    cliente,
    clienteId,
    entrar,
    cadastrar,
    sair,
    pronto,
    painel,
    consoles,
    usos,
    catalogo,
    jogo,
    plataforma,
    versao,
    reserva,
    estoque,
    unidades,
    meusFavoritos,
    favoritar,
    aba,
    ir,
    modal,
    abrir,
    carrinho,
    setCarrinho,
    executar,
    ocupado,
    aviso,
    setAviso,
    falha,
  };
}

export const Contexto = createContext<ReturnType<typeof useDados> | null>(null);
export function useLoja() {
  return useContext(Contexto)!;
}
