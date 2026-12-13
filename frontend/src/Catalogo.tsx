import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  SlidersHorizontal,
  Star,
  X,
  Zap,
  Gamepad2,
  Bookmark,
  Check,
  ChevronUp,
} from "lucide-react";
import { capa, useLoja, type Jogo } from "./loja";

function Destaques() {
  const { t, jogo, abrir, estoque, dinheiro } = useLoja();
  const slides = [
    {
      id: 1,
      descricao: t(
        "Explore as paisagens do México em alta velocidade e pilote centenas de carros em um mundo aberto.",
        "Explore the landscapes of Mexico at full speed and drive hundreds of cars in an open world.",
      ),
    },
    {
      id: 3,
      descricao: t(
        "Desvende os segredos de um reino subterrâneo e enfrente os perigos de Hallownest.",
        "Uncover the secrets of an underground kingdom and brave the perils of Hallownest.",
      ),
    },
    {
      id: 4,
      descricao: t(
        "Desafie o deus dos mortos e lute para escapar do submundo da mitologia grega.",
        "Defy the god of the dead and fight your way out of the Greek underworld.",
      ),
    },
    {
      id: 2,
      descricao: t(
        "Transforme um terreno esquecido em uma fazenda e faça novas amizades no vale.",
        "Turn an overgrown plot into a thriving farm and make new friends in the valley.",
      ),
    },
  ];
  const [indice, setIndice] = useState(0);
  const { id, descricao } = slides[indice];
  const destaque = jogo(id);
  const ofertas = destaque.plataformas.filter(
    (p) => estoque({ jogoId: id, plataformaId: p.id }) > 0,
  );
  const preco = Math.min(...ofertas.map((p) => p.precoDiarioCentavos));
  return (
    <section className="hero" aria-label={t("Destaques", "Highlights")}>
      <img key={id} className="hero-art" src={capa(id, true)} alt="" />
      <div className="hero-info" aria-live="polite">
        <div className="eyebrow">
          <Zap size={16} fill="currentColor" />
          {t("Em destaque", "Featured game")}
        </div>
        <h1>{destaque.titulo}</h1>
        <p>{descricao}</p>
        <div className="hero-action">
          <button className="btn primary" onClick={() => abrir({ tipo: "jogo", id })}>
            <Gamepad2 size={21} />
            {ofertas.length ? t("Alugar agora", "Rent now") : t("Ver detalhes", "Details")}
          </button>
          {ofertas.length > 0 && (
            <span>
              {t("A partir de", "From")} <b>{dinheiro(preco)}</b>
              {t("/dia", "/day")}
            </span>
          )}
        </div>
      </div>
      <div className="dots">
        {slides.map((s, i) => (
          <button
            key={s.id}
            aria-label={jogo(s.id).titulo}
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
          />
        ))}
      </div>
      <div className="arrows">
        <button
          className="icon"
          aria-label={t("Destaque anterior", "Previous game")}
          onClick={() => setIndice((indice + slides.length - 1) % slides.length)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label={t("Próximo destaque", "Next game")}
          onClick={() => setIndice((indice + 1) % slides.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}

export function Nota({ id }: { id: number }) {
  const { painel, ingles } = useLoja();
  const notas = painel!.avaliacoes.filter((a) => a.jogoId === id);
  if (!notas.length) return null;
  const media = notas.reduce((s, n) => s + n.nota, 0) / notas.length;
  return (
    <span className="rating">
      <Star size={14} fill="currentColor" />
      {media.toFixed(1).replace(".", ingles ? "." : ",")}
    </span>
  );
}

function Card({ item, plataforma }: { item: Jogo; plataforma: number }) {
  const { estoque, t, meusFavoritos, favoritar, reserva, dinheiro, abrir } = useLoja();
  const { id, titulo, plataformas } = item;
  const fav = meusFavoritos.includes(id);
  const opcoes = plataformas.filter((p) => !plataforma || p.id === plataforma);
  const livres = opcoes.filter((p) => estoque({ jogoId: id, plataformaId: p.id }) > 0);
  const reservado = opcoes.some((p) => reserva({ jogoId: id, plataformaId: p.id }));
  return (
    <article className="card">
      <button className="game" onClick={() => abrir({ tipo: "jogo", id, plataforma })}>
        <div className="cover">
          <img src={capa(id)} alt="" />
          {reservado && (
            <span className="booked">
              <Bookmark size={12} />
              {t("Reservado", "Reserved")}
            </span>
          )}
        </div>
        <div className="card-content">
          <div className="row">
            <h3>{titulo}</h3>
            <Nota id={id} />
          </div>
          <div className="platforms">
            {plataformas.map((p) => (
              <span key={p.id}>{p.nome}</span>
            ))}
          </div>
          <div className="row price">
            {livres.length ? (
              <span>
                <strong>{dinheiro(Math.min(...livres.map((p) => p.precoDiarioCentavos)))}</strong>{" "}
                {t("/dia", "/day")}
              </span>
            ) : (
              <span>{t("Esgotado", "Sold out")}</span>
            )}
            <ArrowRight size={19} />
          </div>
        </div>
      </button>
      <button
        className="icon fav"
        aria-label={t("Favoritar ", "Favorite ") + titulo}
        aria-pressed={fav}
        onClick={() => favoritar(id)}
      >
        <Heart size={18} fill={fav ? "currentColor" : "none"} />
      </button>
    </article>
  );
}

export function Catalogo() {
  const { catalogo, t, meusFavoritos, estoque, modal } = useLoja();
  const [busca, setBusca] = useState("");
  const [plataforma, setPlataforma] = useState(0);
  const [filtro, setFiltro] = useState(false);
  const [favoritos, setFavoritos] = useState(false);
  const [livres, setLivres] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function teclado(e: KeyboardEvent) {
      if (modal) return;
      if (e.key === "/" && document.activeElement !== campo.current) {
        e.preventDefault();
        campo.current?.focus();
      }
      if (e.key === "Escape") setFiltro(false);
    }
    function fora(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) setFiltro(false);
    }
    document.addEventListener("keydown", teclado);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", teclado);
      document.removeEventListener("pointerdown", fora);
    };
  }, [modal]);
  const plataformas = new Map(
    catalogo.flatMap((j) => j.plataformas.map((p) => [p.id, p.nome] as const)),
  );
  const ordem = [3, 2, 4, 6, 1, 5, 7, 8];
  const lista = catalogo
    .filter(
      (j) =>
        j.titulo.toLowerCase().includes(busca.trim().toLowerCase()) &&
        (!favoritos || meusFavoritos.includes(j.id)) &&
        j.plataformas.some(
          (p) =>
            (!plataforma || plataforma === p.id) &&
            (!livres || estoque({ jogoId: j.id, plataformaId: p.id }) > 0),
        ),
    )
    .sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));
  function limpar() {
    setPlataforma(0);
    setFavoritos(false);
    setLivres(false);
    setBusca("");
    setFiltro(false);
  }
  const filtros = [plataforma, favoritos, livres].filter(Boolean).length;
  return (
    <>
      <Destaques />
      <section>
        <div className="toolbar">
          <h2>
            {t("Catálogo de jogos", "Game catalog")} <span className="count">{lista.length}</span>
          </h2>
          <div className="tools">
            <label className="search">
              <Search size={19} />
              <input
                ref={campo}
                type="search"
                placeholder={t("Buscar jogos...", "Search games...")}
                aria-label={t("Buscar jogos", "Search games")}
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              {!busca && <kbd>/</kbd>}
            </label>
            <div className="filter" ref={menu}>
              <button
                className={"btn secondary" + (filtros ? " selected" : "")}
                aria-expanded={filtro}
                onClick={() => setFiltro(!filtro)}
              >
                <SlidersHorizontal size={17} />
                {t("Filtros", "Filters")} {filtros || ""}
                {filtro ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {filtro && (
                <div className="menu">
                  <div className="row">
                    <b>{t("Plataforma", "Platform")}</b>
                    <button
                      className="icon"
                      aria-label={t("Fechar", "Close")}
                      onClick={() => setFiltro(false)}
                    >
                      <X size={17} />
                    </button>
                  </div>
                  {[[0, t("Todas", "All")] as const, ...plataformas].map(([id, nome]) => (
                    <button
                      key={id}
                      onClick={() => setPlataforma(id)}
                      aria-pressed={id === plataforma}
                    >
                      {nome}
                      {id === plataforma && <Check size={16} />}
                    </button>
                  ))}
                  <hr />
                  <label>
                    <input
                      type="checkbox"
                      checked={favoritos}
                      onChange={() => setFavoritos(!favoritos)}
                    />
                    {t("Meus favoritos", "My favorites")}
                  </label>
                  <label>
                    <input type="checkbox" checked={livres} onChange={() => setLivres(!livres)} />
                    {t("Somente disponíveis", "Available only")}
                  </label>
                  <button className="btn primary" onClick={() => setFiltro(false)}>
                    {t("Ver jogos", "Show games")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        {filtros > 0 && (
          <button className="link" onClick={limpar}>
            {t("Limpar filtros", "Clear filters")} <X size={14} />
          </button>
        )}
        <div className="grid">
          {lista.map((j) => (
            <Card item={j} plataforma={plataforma} key={j.id} />
          ))}
        </div>
        {lista.length === 0 && (
          <div className="empty">
            <Search />
            <h3>{t("Nenhum jogo encontrado", "No games found")}</h3>
            <button className="link" onClick={limpar}>
              {t("Limpar filtros", "Clear filters")}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
