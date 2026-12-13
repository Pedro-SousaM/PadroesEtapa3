import { useState } from "react";
import {
  Bell,
  Bookmark,
  Check,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Share2,
  CircleAlert,
  QrCode,
} from "lucide-react";
import { capa, useLoja, type Jogo } from "./loja";
import { Nota } from "./Catalogo";

function Contador({
  valor,
  limite,
  alterar,
  nome,
}: {
  valor: number;
  limite: number;
  alterar: (n: number) => void;
  nome: string;
}) {
  return (
    <div className="row">
      <span>{nome}</span>
      <div className="stepper">
        <button aria-label={nome + " −"} disabled={valor <= 1} onClick={() => alterar(valor - 1)}>
          <Minus size={16} />
        </button>
        <strong>{valor}</strong>
        <button
          aria-label={nome + " +"}
          disabled={valor >= limite}
          onClick={() => alterar(valor + 1)}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

function Avaliacoes({ jogo }: { jogo: Jogo }) {
  const { t, painel, clienteId, abrir, executar, ocupado, data } = useLoja();
  const avaliacoes = painel!.avaliacoes.filter((a) => a.jogoId === jogo.id);
  const minha = avaliacoes.find((a) => a.clienteId === clienteId);
  const alugou = painel!.locacoes.some((l) => l.itens.some((i) => i.jogoId === jogo.id));
  const [nota, setNota] = useState(minha?.nota ?? 0);
  const [comentario, setComentario] = useState(minha?.comentario ?? "");
  return (
    <div className="stack">
      {alugou ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void executar(
              "/jogos/" + jogo.id + "/avaliacoes",
              { clienteId, nota, comentario },
              t("Avaliação publicada", "Review posted"),
            );
          }}
        >
          <div className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n + "/5"}
                aria-pressed={n === nota}
                onClick={() => setNota(n)}
              >
                <Star fill={n <= nota ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <textarea
            placeholder={t("Como foi jogar?", "How was the game?")}
            maxLength={500}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
          <button className="btn primary" disabled={!nota || ocupado}>
            {minha
              ? t("Atualizar avaliação", "Update review")
              : t("Publicar avaliação", "Post review")}
          </button>
        </form>
      ) : (
        <p>
          {t("Alugue este jogo para deixar sua avaliação.", "Rent this game to leave a review.")}
        </p>
      )}
      {!avaliacoes.length && <small>{t("Ainda não há avaliações.", "No reviews yet.")}</small>}
      {avaliacoes.map((a) => (
        <div className="box" key={a.clienteId}>
          <div className="row">
            <b>{a.cliente.nome}</b>
            <span className="rating">
              <Star fill="currentColor" size={16} />
              {a.nota}/5
            </span>
          </div>
          {a.comentario && <p>{a.comentario}</p>}
          <div className="row">
            <small>{data(a.data)}</small>
            {a.clienteId === clienteId && (
              <button
                className="link"
                onClick={() =>
                  abrir({
                    tipo: "compartilhar",
                    texto: jogo.titulo + " • " + a.nota + "/5 — " + a.comentario + " #Playloop",
                  })
                }
              >
                <Share2 size={16} />
                {t("Compartilhar", "Share")}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Detalhes({
  id,
  plataforma,
  avaliar,
}: {
  id: number;
  plataforma?: number;
  avaliar?: boolean;
}) {
  const {
    jogo,
    t,
    dinheiro,
    estoque,
    reserva,
    painel,
    versao,
    unidades,
    clienteId,
    carrinho,
    setCarrinho,
    abrir,
    executar,
    ocupado,
    data,
  } = useLoja();
  const item = jogo(id);
  const opcoes = [...item.plataformas].sort(
    (a, b) => a.precoDiarioCentavos - b.precoDiarioCentavos,
  );
  const [pid, setPid] = useState(
    plataforma ||
      opcoes.find((p) => estoque({ jogoId: id, plataformaId: p.id }) > 0)?.id ||
      opcoes[0].id,
  );
  const [reviews, setReviews] = useState(!!avaliar);
  const [dias, setDias] = useState(1);
  const [quantidade, setQuantidade] = useState(1);
  const p = opcoes.find((p) => p.id === pid)!;
  const v = { jogoId: id, plataformaId: pid };
  const hold = reserva(v);
  const aviso = painel!.avisos.some(versao(v));
  const livres = estoque(v);
  const max = unidades(v);
  const avaliadas = painel!.avaliacoes.filter((a) => a.jogoId === id);
  return (
    <>
      <img className="detail-art" src={capa(id)} alt="" />
      <div className="pad stack">
        <div className="row">
          <h2>{item.titulo}</h2>
          <Nota id={id} />
        </div>
        <div className="tabs">
          <button aria-pressed={!reviews} onClick={() => setReviews(false)}>
            {t("Locação", "Rental")}
          </button>
          <button aria-pressed={reviews} onClick={() => setReviews(true)}>
            {t("Avaliações", "Reviews")} ({avaliadas.length})
          </button>
        </div>
        {reviews ? (
          <Avaliacoes jogo={item} />
        ) : (
          <>
            <div className="row">
              <b>{t("Plataforma", "Platform")}</b>
              <small className={livres ? "green" : ""}>
                {hold
                  ? t("Reservado até ", "Held until ") + data(hold.expiraEm)
                  : livres
                    ? t("Disponível", "Available") + " · " + livres
                    : t("Esgotado", "Sold out")}
              </small>
            </div>
            <div className="options">
              {opcoes.map((op) => (
                <button
                  key={op.id}
                  aria-pressed={pid === op.id}
                  onClick={() => {
                    setPid(op.id);
                    setQuantidade(1);
                  }}
                >
                  {op.nome}
                  <small>
                    {dinheiro(op.precoDiarioCentavos)}
                    {t("/dia", "/day")}
                  </small>
                </button>
              ))}
            </div>
            {!livres ? (
              <button
                className="btn primary"
                disabled={ocupado}
                onClick={() =>
                  executar(
                    "/avisos",
                    { clienteId, ...v, ativo: !aviso },
                    aviso
                      ? t("Aviso removido", "Alert removed")
                      : t("Aviso ativado", "Alert enabled"),
                  )
                }
              >
                <Bell size={18} />
                {aviso
                  ? t("Cancelar aviso", "Cancel alert")
                  : t("Avisar quando disponível", "Notify me when available")}
              </button>
            ) : max < 1 ? (
              <button className="btn primary" onClick={() => abrir({ tipo: "carrinho" })}>
                {t("Ver carrinho", "View cart")}
              </button>
            ) : (
              <>
                <Contador nome={t("Dias", "Days")} valor={dias} alterar={setDias} limite={365} />
                <Contador
                  nome={t("Cópias", "Copies")}
                  valor={quantidade}
                  alterar={setQuantidade}
                  limite={max}
                />
                <hr />
                <div className="row">
                  <strong>Total</strong>
                  <h3 className="green">{dinheiro(dias * quantidade * p.precoDiarioCentavos)}</h3>
                </div>
                <button
                  className="btn primary"
                  disabled={ocupado || quantidade > max}
                  onClick={() => {
                    setCarrinho([...carrinho, { ...v, dias, quantidade }]);
                    abrir({ tipo: "carrinho" });
                  }}
                >
                  <ShoppingBag size={18} />
                  {t("Adicionar ao carrinho", "Add to cart")}
                </button>
                {!hold && (
                  <button
                    className="link center"
                    disabled={ocupado}
                    onClick={() =>
                      executar(
                        "/reservas",
                        { clienteId, ...v },
                        t("Uma cópia reservada por 15 minutos.", "One copy held for 15 minutes."),
                      )
                    }
                  >
                    <Bookmark size={16} />
                    {t("Reservar uma cópia por 15 min", "Hold a copy for 15 min")}
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

export function Carrinho() {
  const {
    carrinho,
    setCarrinho,
    t,
    dinheiro,
    jogo,
    plataforma,
    unidades,
    clienteId,
    ir,
    executar,
    ocupado,
    moeda,
    painel,
  } = useLoja();
  const [metodo, setMetodo] = useState("pix");
  const total = carrinho.reduce(
    (s, i) => s + i.quantidade * i.dias * plataforma(i).precoDiarioCentavos,
    0,
  );
  const metodos = [
    { id: "pix", label: "Pix", icon: QrCode },
    { id: "cartao", label: t("Cartão", "Card"), icon: CreditCard },
    { id: "recusar", label: t("Recusar", "Decline"), icon: CircleAlert },
  ];
  return (
    <div className="pad stack">
      <h2>{t("Seu carrinho", "Your cart")}</h2>
      {!carrinho.length ? (
        <p>{t("Seu carrinho está vazio.", "Your cart is empty.")}</p>
      ) : (
        <>
          {carrinho.map((i, index) => (
            <div className="line" key={index}>
              <img src={capa(i.jogoId)} alt="" />
              <div>
                <strong>{jogo(i.jogoId).titulo}</strong>
                <small>
                  {plataforma(i).nome} · {i.dias}d × {i.quantidade} ·{" "}
                  {dinheiro(plataforma(i).precoDiarioCentavos * i.dias * i.quantidade)}
                </small>
                {unidades(i) < 0 && (
                  <small className="danger">
                    {t("Estoque insuficiente.", "Not enough copies.")}
                  </small>
                )}
              </div>
              <button
                aria-label={t("Remover", "Remove")}
                className="icon"
                onClick={() => setCarrinho(carrinho.filter((_, j) => j !== index))}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          <hr />
          <div className="row">
            <strong>Total</strong>
            <h3 className="green">{dinheiro(total)}</h3>
          </div>
          {moeda === "USD" && (
            <small>
              US$ 1 = R$ {painel!.cotacaoUSD.toFixed(2)} ·{" "}
              {t("Conversão demonstrativa", "Demo conversion")}
            </small>
          )}
          <b>{t("Pagamento simulado", "Simulated payment")}</b>
          <div className="options">
            {metodos.map((m) => (
              <button key={m.id} aria-pressed={metodo === m.id} onClick={() => setMetodo(m.id)}>
                <m.icon size={19} />
                {m.label}
              </button>
            ))}
          </div>
          <small>
            {t(
              "Nenhum valor será cobrado. Escolha “Recusar” para testar uma falha.",
              "No charge will be made. Choose “Decline” to test a failed payment.",
            )}
          </small>
          <button
            className="btn primary"
            disabled={ocupado || carrinho.some((i) => unidades(i) < 0)}
            onClick={() =>
              executar(
                "/checkout",
                { clienteId, itens: carrinho, metodo },
                t("Pagamento aprovado. Boa diversão!", "Payment approved. Enjoy!"),
                () => {
                  setCarrinho([]);
                  ir("locacoes");
                },
              )
            }
          >
            <Check size={19} />
            {t("Confirmar pagamento", "Confirm payment")}
          </button>
        </>
      )}
      <button className="link center" onClick={() => ir("catalogo")}>
        {t("Continuar explorando", "Keep browsing")}
      </button>
    </div>
  );
}
