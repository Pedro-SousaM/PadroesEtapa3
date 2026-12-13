import { FormEvent, useState } from "react";
import { mensagemErro, useLoja } from "./loja";

export function Acesso() {
  const { t, ingles, setIngles, entrar, cadastrar, falha } = useLoja();
  const [criar, setCriar] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      if (criar) await cadastrar({ nome, email, telefone, senha });
      else await entrar(email, senha);
    } catch (e) {
      setErro(mensagemErro(ingles, (e as Error).message));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="wrap">
      <form className="box stack auth" onSubmit={enviar}>
        <div className="brand">
          <img src="/marca.svg" alt="" />
          Playloop
        </div>
        <h1>{criar ? t("Criar conta", "Create account") : t("Entrar", "Sign in")}</h1>
        <p>
          {t(
            "Use seu e-mail e sua senha para alugar jogos e usar os consoles no salão.",
            "Use your email and password to rent games and play on the floor consoles.",
          )}
        </p>
        {(erro || falha) && (
          <p role="alert" className="danger">
            {erro || falha}
          </p>
        )}
        {criar && (
          <>
            <label className="field">
              {t("Nome", "Name")}
              <input value={nome} autoComplete="name" onChange={(e) => setNome(e.target.value)} required />
            </label>
            <label className="field">
              {t("Telefone", "Phone")}
              <input
                value={telefone}
                autoComplete="tel"
                onChange={(e) => setTelefone(e.target.value)}
                required
              />
            </label>
          </>
        )}
        <label className="field">
          {t("E-mail", "Email")}
          <input
            type="email"
            value={email}
            autoComplete="username"
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="field">
          {t("Senha", "Password")}
          <input
            type="password"
            value={senha}
            autoComplete={criar ? "new-password" : "current-password"}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </label>
        <button className="btn primary" type="submit" disabled={ocupado}>
          {criar ? t("Cadastrar", "Register") : t("Entrar", "Sign in")}
        </button>
        <button
          className="btn secondary"
          type="button"
          onClick={() => {
            setCriar((atual) => !atual);
            setErro("");
          }}
        >
          {criar ? t("Já tenho conta", "I already have an account") : t("Criar conta", "Create account")}
        </button>
        <div className="options">
          <button type="button" aria-pressed={!ingles} onClick={() => setIngles(false)}>
            Português
          </button>
          <button type="button" aria-pressed={ingles} onClick={() => setIngles(true)}>
            English
          </button>
        </div>
        <small>
          {t(
            "Demonstração: ana@example.com / ana12345 · bruno@example.com / bruno12345",
            "Demo: ana@example.com / ana12345 · bruno@example.com / bruno12345",
          )}
        </small>
      </form>
    </main>
  );
}
