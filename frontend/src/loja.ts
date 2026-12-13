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
type Cliente = { id: number; nome: string };
export type Aba = "catalogo" | "locacoes" | "reservas";
export type Modal =
  | { tipo: "jogo"; id: number; plataforma?: number; avaliar?: boolean }
  | { tipo: "compartilhar"; texto: string }
  | { tipo: "devolver"; id: number }
  | { tipo: "carrinho" | "notificacoes" | "preferencias" | "perfil" }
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

async function api<T>(rota: string, corpo?: unknown, method = corpo ? "POST" : "GET"): Promise<T> {
  const resposta = await fetch(rota, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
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
};

export function useDados() {
  const [ingles, setIngles] = usePersistido("playloop.en", false);
  const [moeda, setMoeda] = usePersistido<"BRL" | "USD">("playloop.moeda", "BRL");
  const [clienteId, selecionar] = usePersistido("playloop.cliente", 1);
  const [favoritos, setFavoritos] = usePersistido<Record<number, number[]>>(
    "playloop.favoritos",
    {},
  );
  const [catalogo, setCatalogo] = useState<Jogo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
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
  const cliente = clientes.find((c) => c.id === clienteId);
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
    const id = ++versaoConsulta.current;
    try {
      const dados = await api<Conta>("/clientes/" + clienteId + "/painel");
      if (id === versaoConsulta.current) {
        setPainel(dados);
        setErro((anterior) => (anterior === "offline" ? "" : anterior));
      }
    } catch {
      if (id === versaoConsulta.current) setErro("offline");
    }
  }, [clienteId]);
  useEffect(() => {
    Promise.all([api<Jogo[]>("/jogos"), api<Cliente[]>("/clientes")])
      .then(([j, c]) => {
        setCatalogo(j);
        setClientes(c);
      })
      .catch(() => setErro("offline"));
  }, []);
  useEffect(() => {
    void atualizar();
    const timer = setInterval(atualizar, 15_000);
    window.addEventListener("focus", atualizar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", atualizar);
    };
  }, [atualizar]);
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
  function trocar(id: number) {
    if (id !== clienteId) {
      setPainel(undefined);
      selecionar(id);
      setCarrinho([]);
      setAviso("");
    }
    ir("catalogo");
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
      setErro(t(msg, erros[msg] ?? "Could not complete this action. Try again."));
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
    clientes,
    clienteId,
    trocar,
    painel,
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
