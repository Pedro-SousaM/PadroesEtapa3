import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  Gamepad2,
  Globe2,
  LayoutGrid,
  LibraryBig,
  ShoppingBag,
  X,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./estilos.css";
import { Contexto, useDados, useLoja } from "./loja";
import { Acesso } from "./Acesso";
import { Catalogo } from "./Catalogo";
import { Carrinho, Detalhes } from "./Compra";
import { Consoles } from "./Consoles";
import { Compartilhar, Locacoes, Notificacoes, Reservas } from "./Conta";

function Cabecalho() {
  const { t, cliente, ingles, moeda, aba, ir, abrir, carrinho, painel } = useLoja();
  const nav = [
    { id: "catalogo", texto: t("Catálogo", "Catalog"), icone: LayoutGrid },
    { id: "locacoes", texto: t("Minhas locações", "My rentals"), icone: LibraryBig },
    { id: "reservas", texto: t("Reservas", "Reservations"), icone: Bookmark },
    { id: "consoles", texto: t("Consoles", "Consoles"), icone: Gamepad2 },
  ] as const;
  return (
    <header>
      <div className="wrap header">
        <button className="brand" onClick={() => ir("catalogo")}>
          <img src="/marca.svg" alt="" />
          Playloop
        </button>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              aria-current={aba === n.id ? "page" : undefined}
              onClick={() => ir(n.id)}
            >
              <n.icone size={17} />
              {n.texto}
            </button>
          ))}
        </nav>
        <div className="account">
          <button
            className="language"
            aria-label={t("Idioma e moeda", "Language and currency")}
            onClick={() => abrir({ tipo: "preferencias" })}
          >
            <Globe2 size={18} />
            <span>
              {ingles ? "EN" : "PT"} · {moeda}
            </span>
            <ChevronDown size={14} />
          </button>
          <button
            className="icon"
            aria-label={t("Notificações", "Notifications")}
            onClick={() => abrir({ tipo: "notificacoes" })}
          >
            <Bell size={21} />
            {painel!.notificacoes.some((n) => !n.lida) && <i />}
          </button>
          <button
            className="icon"
            aria-label={t("Carrinho", "Cart")}
            onClick={() => abrir({ tipo: "carrinho" })}
          >
            <ShoppingBag size={21} />
            {carrinho.length > 0 && <i>{carrinho.length}</i>}
          </button>
          <button className="profile" onClick={() => abrir({ tipo: "conta" })}>
            <b>
              {cliente!.nome
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </b>
            <span>{cliente!.nome}</span>
            <ChevronDown size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}

function Janela() {
  const {
    t,
    ingles,
    setIngles,
    moeda,
    setMoeda,
    cliente,
    clienteId,
    modal,
    sair,
    abrir,
    falha,
    ocupado,
    executar,
  } = useLoja();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  if (!modal) return null;
  return (
    <dialog
      ref={ref}
      aria-label={t("Opções da loja", "Store options")}
      onCancel={(e) => {
        e.preventDefault();
        abrir(null);
      }}
      onClick={(e) => {
        if (e.target === ref.current) abrir(null);
      }}
    >
      <div className="dialog-inner">
        <button
          className="icon close"
          aria-label={t("Fechar", "Close")}
          onClick={() => abrir(null)}
        >
          <X size={20} />
        </button>
        {falha && (
          <div role="alert" className="error">
            {falha}
          </div>
        )}
        {modal.tipo === "jogo" && <Detalhes {...modal} />}
        {modal.tipo === "carrinho" && <Carrinho />}
        {modal.tipo === "compartilhar" && <Compartilhar texto={modal.texto} />}
        {modal.tipo === "notificacoes" && <Notificacoes />}
        {modal.tipo === "devolver" && (
          <div className="pad stack">
            <h2>{t("Devolver agora?", "Return now?")}</h2>
            <p>
              {t(
                "Todas as cópias deste item serão liberadas. O valor pago permanece o mesmo.",
                "All copies of this item will be released. The payment will stay the same.",
              )}
            </p>
            <button
              className="btn primary"
              disabled={ocupado}
              onClick={() =>
                executar(
                  "/clientes/" + clienteId + "/itens/" + modal.id + "/devolucao",
                  {},
                  t("Devolução confirmada", "Return confirmed"),
                )
              }
            >
              {t("Confirmar devolução", "Confirm return")}
            </button>
          </div>
        )}
        {modal.tipo === "conta" && (
          <div className="pad stack">
            <h2>{t("Conta", "Account")}</h2>
            <p>{cliente!.nome}</p>
            <p>{cliente!.email}</p>
            <p>{cliente!.telefone}</p>
            <button className="btn primary" onClick={sair}>
              {t("Sair", "Log out")}
            </button>
          </div>
        )}
        {modal.tipo === "preferencias" && (
          <div className="pad stack">
            <h2>{t("Idioma e moeda", "Language and currency")}</h2>
            <b>{t("Idioma", "Language")}</b>
            <div className="options">
              <button aria-pressed={!ingles} onClick={() => setIngles(false)}>
                Português
              </button>
              <button aria-pressed={ingles} onClick={() => setIngles(true)}>
                English
              </button>
            </div>
            <b>{t("Moeda", "Currency")}</b>
            <div className="options">
              {(["BRL", "USD"] as const).map((m) => (
                <button key={m} aria-pressed={m === moeda} onClick={() => setMoeda(m)}>
                  {m}
                </button>
              ))}
            </div>
            <button className="btn primary" onClick={() => abrir(null)}>
              {t("Concluir", "Done")}
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

function App() {
  const loja = useDados();
  const { t, painel, cliente, pronto, aba, catalogo, modal, falha, aviso } = loja;
  if (!pronto || (cliente && (!painel || !catalogo.length)))
    return (
      <div className="empty">
        {falha || t("Carregando catálogo…", "Loading catalog…")}
        {falha && (
          <button className="btn primary" onClick={() => location.reload()}>
            {t("Tentar novamente", "Retry")}
          </button>
        )}
      </div>
    );
  if (!cliente)
    return (
      <Contexto.Provider value={loja}>
        <Acesso />
      </Contexto.Provider>
    );
  return (
    <Contexto.Provider value={loja}>
      <Cabecalho />
      <main className="wrap">
        {aba === "catalogo" ? (
          <Catalogo />
        ) : aba === "locacoes" ? (
          <Locacoes />
        ) : aba === "reservas" ? (
          <Reservas />
        ) : (
          <Consoles />
        )}
      </main>
      {modal && <Janela key={modal.tipo} />}
      {!modal && (aviso || falha) && (
        <div role="status" className="toast">
          {!falha && <Check className="green" size={18} />}
          {falha || aviso}
        </div>
      )}
    </Contexto.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
