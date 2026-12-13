import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { iniciarAmbienteTemporario } from "../scripts/ambiente-temporario.js";
import { ServicoDaLoja } from "../src/application/services/servico-da-loja.js";
import { ServicoDeConsole } from "../src/application/services/servico-de-console.js";
import { RepositorioDaLojaPrisma } from "../src/adapters/output/persistence/repositorio-da-loja-prisma.js";
import { RepositorioDeConsolePrisma } from "../src/adapters/output/persistence/repositorio-de-console-prisma.js";
import { PagamentoSimulado } from "../src/adapters/output/simuladores.js";
import { DIA, PRAZO_RESERVA } from "../src/domain/entities/loja.js";
import type { Painel } from "../src/application/ports/input/loja-service.js";

let ambiente: Awaited<ReturnType<typeof iniciarAmbienteTemporario>>;
beforeAll(async () => {
  ambiente = await iniciarAmbienteTemporario();
}, 30_000);
afterAll(async () => {
  await ambiente?.encerrar();
});

async function api<T = unknown>(
  url: string,
  status: number,
  body?: object,
  method = body ? "POST" : "GET",
) {
  const res = await fetch(ambiente.base + url, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const dados = res.status === 204 ? undefined : await res.json();
  expect(res.status, JSON.stringify(dados)).toBe(status);
  return dados as T;
}
const painel = (id = 1) => api<Painel>("/clientes/" + id + "/painel", 200);
const hades = { jogoId: 4, plataformaId: 2 };
const pedido = { clienteId: 1, itens: [{ ...hades, dias: 1 }], metodo: "pix" };

describe("Reservas e pagamento", () => {
  it("reserva a última cópia, protege a titularidade e evita que outro cliente a compre", async () => {
    const r = await api<{ id: number }>("/reservas", 201, { ...hades, clienteId: 1 });
    await api("/reservas", 422, { ...hades, clienteId: 2 });
    await api("/reservas", 422, { ...hades, clienteId: 1 });
    await api("/clientes/2/reservas/" + r.id, 404, undefined, "DELETE");
    await api("/checkout", 422, { ...pedido, clienteId: 2 });
    await api("/checkout", 422, { ...pedido, itens: [...pedido.itens, ...pedido.itens] });
    await api("/avisos", 204, { ...hades, clienteId: 2, ativo: true });
    expect((await painel(2)).avisos).toHaveLength(1);
    expect((await painel()).reservas).toHaveLength(1);
    await api("/clientes/1/reservas/" + r.id, 204, undefined, "DELETE");
    expect((await painel(2)).notificacoes).toContainEqual(
      expect.objectContaining({ tipo: "disponivel", ...hades }),
    );
  });
  it("reverte pagamento recusado, preserva a reserva e calcula o total pelo catálogo", async () => {
    const antes = await ambiente.prisma.locacao.count();
    await api("/reservas", 201, { ...hades, clienteId: 1 });
    await api("/checkout", 422, { ...pedido, metodo: "recusar" });
    expect(await ambiente.prisma.locacao.count()).toBe(antes);
    expect((await painel()).reservas).toHaveLength(1);
    const { locacaoId, valorCentavos } = await api<{ locacaoId: number; valorCentavos: number }>(
      "/checkout",
      201,
      { ...pedido, valorCentavos: 1 },
    );
    expect(valorCentavos).toBe(550);
    await api("/locacoes/" + locacaoId + "/pagamentos", 422, { clienteId: 1, metodo: "pix" });
    await api("/locacoes/" + locacaoId + "/jogos", 422, pedido.itens[0]);
    const p = await painel();
    expect(p.reservas).toHaveLength(0);
    expect(p.conquistas).toContain("primeira");
    expect(p.notificacoes.filter((n) => n.tipo === "vence")).toHaveLength(1);
    const item = p.locacoes[0].itens[0];
    await api("/clientes/2/itens/" + item.id + "/devolucao", 404, {});
    await api("/clientes/1/itens/" + item.id + "/devolucao", 204, {});
    await api("/clientes/1/notificacoes/lidas", 204, {});
    expect((await painel()).notificacoes.every((n) => n.lida)).toBe(true);
  });
  it("protege a última licença contra duas requisições simultâneas", async () => {
    const respostas = await Promise.all(
      [1, 2].map((clienteId) =>
        fetch(ambiente.base + "/reservas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clienteId, ...hades, plataformaId: 3 }),
        }),
      ),
    );
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 422]);
  });
  it("paga um pedido da etapa 1 com prazos e quantidades independentes", async () => {
    const { id } = await api<{ id: number }>("/locacoes", 201, {
      clienteId: 2,
      itens: [
        { jogoId: 1, plataformaId: 1, dias: 2 },
        { jogoId: 2, plataformaId: 2, dias: 5, quantidade: 2 },
      ],
    });
    await api("/locacoes/" + id + "/pagamentos", 404, { clienteId: 1, metodo: "pix" });
    await api("/locacoes/" + id + "/pagamentos", 201, { clienteId: 2, metodo: "cartao" });
    const p = await painel(2);
    const locacao = p.locacoes.find((l) => l.locacaoId === id)!;
    expect(locacao.valorCentavos).toBe(4750);
    expect(
      new Date(locacao.itens[1].venceEm).getTime() - new Date(locacao.itens[0].venceEm).getTime(),
    ).toBe(3 * DIA);
    expect(p.conquistas).toContain("multiplataforma");
  });
  it("rejeita método desconhecido, prazo excessivo e pedido vazio", async () => {
    await api("/checkout", 400, { ...pedido, metodo: "invalid" });
    await api("/checkout", 422, { ...pedido, itens: [{ ...hades, dias: 366 }] });
    await api("/checkout", 422, { ...pedido, itens: [] });
  });
});

it("só aceita avaliações após o pagamento e atualiza a média sem duplicar notas", async () => {
  const rota = "/jogos/6/avaliacoes";
  await api(rota, 422, { clienteId: 1, nota: 5 });
  for (const clienteId of [1, 2]) {
    await api("/checkout", 201, {
      clienteId,
      itens: [{ jogoId: 6, plataformaId: 2, dias: 3 }],
      metodo: "pix",
    });
    await api(rota, 201, { clienteId, nota: 5 });
  }
  await api(rota, 422, { clienteId: 1, nota: 5.5 });
  await api(rota, 422, { clienteId: 1, nota: 0 });
  await api(rota, 422, { clienteId: 1, nota: 4, comentario: "a".repeat(501) });
  await api(rota, 201, { clienteId: 1, nota: 4, comentario: "  Muito bom  " });
  expect(await api(rota, 200)).toContainEqual(
    expect.objectContaining({ comentario: "Muito bom", nota: 4 }),
  );
  expect(await api("/jogos/6/media", 200)).toEqual({ quantidade: 2, media: 4.5 });
});

it("expira a reserva, lembra uma vez e devolve automaticamente, sem esperar pelo relógio real", async () => {
  const inicio = Date.now();
  let agora = inicio;
  const receber = vi.fn();
  const loja = new ServicoDaLoja(
    new RepositorioDaLojaPrisma(ambiente.prisma),
    new PagamentoSimulado(),
    [{ receber }],
    () => new Date(agora),
  );
  const jogo = { clienteId: 1, jogoId: 8, plataformaId: 1 };
  await loja.reservar(jogo);
  agora += PRAZO_RESERVA;
  await loja.processarPrazos();
  expect((await loja.painel(1)).reservas.some((r) => r.jogoId === 8)).toBe(false);
  await loja.pagar(1, [{ ...jogo, dias: 2, quantidade: 2 }], "pix");
  await loja.avisar({ clienteId: 2, jogoId: 8, plataformaId: 1 }, true);
  agora += DIA;
  await loja.processarPrazos();
  await loja.processarPrazos();
  agora += DIA;
  await loja.processarPrazos();
  const tipos = receber.mock.calls
    .map(([e]) => e)
    .filter((e) => e.jogoId === 8)
    .map((e) => e.tipo);
  expect(tipos).toEqual(["reservado", "reservaExpirada", "vence", "devolvido", "disponivel"]);
});

describe("Senha e consoles", () => {
  it("cadastra com senha, entra e rejeita credencial incorreta", async () => {
    const email = "carla@example.com";
    await api("/sessao", 401, { email: "ana@example.com", senha: "errada" });
    const criada = await api<{ token: string; cliente: { nome: string; telefone: string } }>(
      "/cadastro",
      201,
      { nome: "Carla Dias", email, telefone: "(98) 98888-0003", senha: "carla123" },
    );
    expect(criada.token).toMatch(/^[a-f0-9]{64}$/);
    expect(criada.cliente).toMatchObject({ nome: "Carla Dias", email, telefone: "98988880003" });
    expect(criada.cliente).not.toHaveProperty("senhaHash");
    await api("/cadastro", 422, {
      nome: "Outra Pessoa",
      email,
      telefone: "98988880004",
      senha: "carla123",
    });
    const sessao = await api<{ token: string }>("/sessao", 200, {
      email: "Ana@Example.com",
      senha: "ana12345",
    });
    const atual = await fetch(ambiente.base + "/sessao", {
      headers: { Authorization: "Bearer " + sessao.token },
    });
    expect(atual.status).toBe(200);
    expect(await atual.json()).toMatchObject({ nome: "Ana Silva", email: "ana@example.com" });
    expect((await fetch(ambiente.base + "/sessao")).status).toBe(401);
  });

  it("cobra a fração de hora e impede uso simultâneo do mesmo console", async () => {
    const consoles = await api<
      { id: number; nome: string; precoHoraCentavos: number; acessorios: string[]; ocupado: boolean }[]
    >("/consoles", 200);
    const xbox = consoles.find((item) => item.nome === "Xbox Series")!;
    expect(xbox).toMatchObject({ acessorios: ["Controle", "Headset"], ocupado: false, precoHoraCentavos: 1500 });
    const uso = await api<{ id: number; custoCentavos: number | null; acessorios: string[] }>("/usos", 201, {
      clienteId: 1,
      consoleId: xbox.id,
    });
    expect(uso.custoCentavos).toBeNull();
    expect(uso.acessorios).toEqual(["Controle", "Headset"]);
    await api("/usos", 422, { clienteId: 2, consoleId: xbox.id });
    const outro = consoles.find((item) => item.id !== xbox.id)!;
    await api("/usos", 422, { clienteId: 1, consoleId: outro.id });
    const fim = await api<{ horas: number; custoCentavos: number }>("/usos/" + uso.id + "/encerramento", 200, {
      clienteId: 1,
    });
    expect(fim).toMatchObject({ horas: 1, custoCentavos: 1500 });
    await api("/usos/" + uso.id + "/encerramento", 404, { clienteId: 1 });
    expect((await api<typeof consoles>("/consoles", 200)).find((item) => item.id === xbox.id)?.ocupado).toBe(
      false,
    );
  });

  it("passa a cobrar a hora seguinte quando o uso ultrapassa 60 minutos", async () => {
    let agora = Date.parse("2026-06-01T15:00:00Z");
    const servico = new ServicoDeConsole(
      new RepositorioDeConsolePrisma(ambiente.prisma),
      () => new Date(agora),
    );
    const ps5 = (await servico.listar()).find((item) => item.nome === "PlayStation 5")!;
    const uso = await servico.iniciar(2, ps5.id);
    agora += 60 * 60 * 1000 + 1;
    const fim = await servico.encerrar(2, uso.id);
    expect(fim.horas).toBe(2);
    expect(fim.custoCentavos).toBe(ps5.precoHoraCentavos * 2);
  });
});
