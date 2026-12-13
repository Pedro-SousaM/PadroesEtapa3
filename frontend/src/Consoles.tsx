import { Gamepad2 } from "lucide-react";
import { useLoja } from "./loja";

export function Consoles() {
  const { t, consoles, usos, dinheiro, data, clienteId, executar, ocupado } = useLoja();
  const ativo = usos.find((uso) => !uso.fim);
  const anteriores = usos.filter((uso) => uso.fim);
  return (
    <section className="page stack">
      <h1>{t("Consoles", "Consoles")}</h1>
      <p>
        {t(
          "Uso no salão. Cada hora ou fração é cobrada por inteiro, com os acessórios do aparelho.",
          "Floor play. Each hour or fraction is billed as a full hour, accessories included.",
        )}
      </p>
      {ativo && (
        <article className="box line">
          <Gamepad2 />
          <div>
            <h3>{ativo.nome}</h3>
            <small>
              {t("Em uso desde ", "In use since ")}
              {data(ativo.inicio)} · {ativo.acessorios.join(", ")} · {dinheiro(ativo.precoHoraCentavos)}
              {t("/hora", "/hour")}
            </small>
          </div>
          <button
            className="btn primary"
            disabled={ocupado}
            onClick={() =>
              executar(
                "/usos/" + ativo.id + "/encerramento",
                { clienteId },
                t("Uso encerrado", "Session ended"),
              )
            }
          >
            {t("Encerrar", "End session")}
          </button>
        </article>
      )}
      {consoles.map((aparelho) => (
        <article className="box line" key={aparelho.id}>
          <Gamepad2 />
          <div>
            <h3>{aparelho.nome}</h3>
            <small>
              {aparelho.acessorios.join(", ")} · {dinheiro(aparelho.precoHoraCentavos)}
              {t("/hora", "/hour")}
            </small>
          </div>
          <button
            className="btn primary"
            disabled={ocupado || aparelho.ocupado || Boolean(ativo)}
            onClick={() =>
              executar(
                "/usos",
                { clienteId, consoleId: aparelho.id },
                t("Uso iniciado", "Session started"),
              )
            }
          >
            {aparelho.ocupado ? t("Em uso", "In use") : t("Começar a usar", "Start using")}
          </button>
        </article>
      ))}
      {anteriores.length > 0 && <h2>{t("Usos anteriores", "Past sessions")}</h2>}
      {anteriores.map((uso) => (
        <article className="box line" key={uso.id}>
          <div>
            <h3>{uso.nome}</h3>
            <small>
              {uso.horas === 1 ? t("1 hora", "1 hour") : uso.horas + t(" horas", " hours")} ·{" "}
              {dinheiro(uso.custoCentavos ?? 0)} · {uso.acessorios.join(", ")}
            </small>
          </div>
        </article>
      ))}
    </section>
  );
}
