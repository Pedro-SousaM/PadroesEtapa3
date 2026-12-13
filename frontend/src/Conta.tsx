import { Bell, Copy, ExternalLink, Gamepad2, Medal, Share2, Star } from "lucide-react";
import { useState } from "react";
import { capa, useLoja } from "./loja";

function Vazio({ titulo }: { titulo: string }) {
  const { t, ir } = useLoja();
  return (
    <div className="empty">
      <Gamepad2 size={40} />
      <h3>{titulo}</h3>
      <button className="btn primary" onClick={() => ir("catalogo")}>
        {t("Explorar catálogo", "Explore catalog")}
      </button>
    </div>
  );
}

export function Reservas() {
  const { painel, jogo, plataforma, t, abrir, clienteId, data, executar, ocupado } = useLoja();
  const { reservas, avisos } = painel!;
  return (
    <section className="page stack">
      <h1>{t("Reservas", "Reservations")}</h1>
      <p>
        {t(
          "Cada reserva guarda uma cópia por 15 minutos. Pague dentro desse prazo para garantir a sua.",
          "Each reservation holds one copy for 15 minutes. Pay within that time to secure yours.",
        )}
      </p>
      {reservas.map((r) => (
        <article className="box line" key={r.id}>
          <img src={capa(r.jogoId)} alt="" />
          <div>
            <h3>{jogo(r.jogoId).titulo}</h3>
            <small>
              {plataforma(r).nome} · {t("Até ", "Until ")}
              {data(r.expiraEm)}
            </small>
          </div>
          <button
            className="btn secondary"
            disabled={ocupado}
            onClick={() =>
              executar(
                "/clientes/" + clienteId + "/reservas/" + r.id,
                undefined,
                t("Reserva cancelada", "Reservation canceled"),
                undefined,
                "DELETE",
              )
            }
          >
            {t("Cancelar", "Cancel")}
          </button>
          <button
            className="btn primary"
            onClick={() => abrir({ tipo: "jogo", id: r.jogoId, plataforma: r.plataformaId })}
          >
            {t("Alugar agora", "Rent now")}
          </button>
        </article>
      ))}
      {!reservas.length && !avisos.length && (
        <Vazio titulo={t("Nenhuma reserva ativa", "No active reservations")} />
      )}
      {avisos.length > 0 && (
        <>
          <h2>{t("Avisos de disponibilidade", "Availability alerts")}</h2>
          {avisos.map((v) => (
            <div className="box line" key={v.jogoId + "-" + v.plataformaId}>
              <Bell />
              <div>
                {jogo(v.jogoId).titulo} · {plataforma(v).nome}
              </div>
              <button
                className="link"
                onClick={() =>
                  executar("/avisos", { ...v, ativo: false }, t("Aviso removido", "Alert removed"))
                }
              >
                {t("Cancelar", "Cancel")}
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

export function Locacoes() {
  const { painel, jogo, plataforma, t, abrir, data, dinheiro } = useLoja();
  const medalhas: Record<string, string> = {
    primeira: t("Primeira locação", "First rental"),
    multiplataforma: t("Multiplataforma", "Multiplatform"),
    explorador: t("Explorador", "Explorer"),
  };
  return (
    <section className="page stack">
      <h1>{t("Minhas locações", "My rentals")}</h1>
      {painel!.conquistas.length > 0 && (
        <>
          <h3>{t("Conquistas", "Achievements")}</h3>
          <div className="actions">
            {painel!.conquistas.map((m) => (
              <button
                className="btn secondary"
                key={m}
                onClick={() =>
                  abrir({
                    tipo: "compartilhar",
                    texto:
                      t("Desbloqueei a conquista ", "I unlocked ") + medalhas[m] + "! #Playloop",
                  })
                }
              >
                <Medal className="green" size={20} />
                {medalhas[m]} <Share2 size={15} />
              </button>
            ))}
          </div>
        </>
      )}
      {!painel!.locacoes.length && (
        <Vazio titulo={t("Você ainda não alugou jogos", "You haven't rented any games yet")} />
      )}
      {painel!.locacoes.map((l) => (
        <article className="box stack" key={l.locacaoId}>
          <div className="row">
            <strong>
              {t("Locação", "Rental")} #{l.locacaoId} · {dinheiro(l.valorCentavos)}
            </strong>
            <button
              className="link"
              onClick={() =>
                abrir({
                  tipo: "compartilhar",
                  texto:
                    t("Aluguei ", "I rented ") +
                    l.itens
                      .map((i) => jogo(i.jogoId).titulo + " (" + plataforma(i).nome + ")")
                      .join(", ") +
                    "! #Playloop",
                })
              }
            >
              <Share2 size={16} />
              {t("Compartilhar", "Share")}
            </button>
          </div>
          <small>
            {t("Pago em ", "Paid on ")}
            {data(l.pagoEm)} · {l.metodo === "pix" ? "Pix" : t("Cartão", "Card")} ·{" "}
            {l.comprovante.slice(0, 12)}
          </small>
          {l.itens.map((i) => (
            <div className="line" key={i.id}>
              <img src={capa(i.jogoId)} alt="" />
              <div>
                <h3>{jogo(i.jogoId).titulo}</h3>
                <small>
                  {plataforma(i).nome} · {i.dias}d × {i.quantidade} ·{" "}
                  {i.devolvido
                    ? t("Devolvido", "Returned")
                    : t("Vence em ", "Due ") + data(i.venceEm)}
                </small>
              </div>
              <button
                className="btn secondary"
                onClick={() => abrir({ tipo: "jogo", id: i.jogoId, avaliar: true })}
              >
                <Star size={16} />
                {t("Avaliar", "Review")}
              </button>
              {!i.devolvido && (
                <button
                  className="btn secondary"
                  onClick={() => abrir({ tipo: "devolver", id: i.id })}
                >
                  {t("Devolver", "Return")}
                </button>
              )}
            </div>
          ))}
        </article>
      ))}
    </section>
  );
}

export function Notificacoes() {
  const { painel, t, data, jogo, plataforma, clienteId, executar } = useLoja();
  const mensagens: Record<string, string> = {
    pago: t("Pagamento confirmado", "Payment confirmed"),
    reservado: t("Cópia reservada por 15 minutos", "Copy held for 15 minutes"),
    reservaExpirada: t("Reserva expirada", "Reservation expired"),
    vence: t("Vence nas próximas 24 horas", "Due within 24 hours"),
    devolvido: t("Cópia devolvida", "Copy returned"),
    disponivel: t("Disponível novamente", "Available again"),
  };
  return (
    <div className="pad stack">
      <h2>{t("Notificações", "Notifications")}</h2>
      {painel!.notificacoes.some((n) => !n.lida) && (
        <button
          className="link"
          onClick={() =>
            executar(
              "/clientes/" + clienteId + "/notificacoes/lidas",
              {},
              t("Notificações lidas", "All caught up"),
            )
          }
        >
          {t("Marcar todas como lidas", "Mark all as read")}
        </button>
      )}
      {!painel!.notificacoes.length && (
        <p>{t("Você ainda não tem notificações.", "You have no notifications yet.")}</p>
      )}
      {painel!.notificacoes.map((n) => (
        <div key={n.id} className="line">
          <Bell size={18} className={n.lida ? "" : "green"} />
          <div>
            <b>{mensagens[n.tipo]}</b>
            <small>
              {n.jogoId && n.plataformaId
                ? jogo(n.jogoId).titulo +
                  " · " +
                  plataforma({ jogoId: n.jogoId, plataformaId: n.plataformaId }).nome
                : t("Locação #", "Rental #") + n.locacaoId}{" "}
              · {data(n.data)}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

const redes = [
  { nome: "WhatsApp", link: (texto: string) => "https://wa.me/?text=" + encodeURIComponent(texto) },
  {
    nome: "X",
    link: (texto: string) => "https://twitter.com/intent/tweet?text=" + encodeURIComponent(texto),
  },
];
export function Compartilhar({ texto }: { texto: string }) {
  const { t } = useLoja();
  const [status, setStatus] = useState("");
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setStatus(t("Copiado!", "Copied!"));
    } catch {
      setStatus(t("Selecione o texto acima para copiar.", "Select the text above to copy."));
    }
  }
  return (
    <div className="pad stack">
      <h2>{t("Compartilhar", "Share")}</h2>
      <p className="box">{texto}</p>
      {redes.map((r) => (
        <a
          className="btn secondary"
          target="_blank"
          rel="noopener noreferrer"
          href={r.link(texto)}
          key={r.nome}
        >
          {r.nome}
          <ExternalLink size={16} />
        </a>
      ))}
      <button className="btn primary" onClick={copiar}>
        <Copy size={17} />
        {status || t("Copiar mensagem", "Copy message")}
      </button>
    </div>
  );
}
