import { strict as assert } from "node:assert";
import { chromium } from "playwright-core";
import { iniciarAmbienteTemporario } from "./ambiente-temporario.js";

const app = await iniciarAmbienteTemporario();
try {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL ?? (process.platform === "win32" ? "msedge" : "chrome"),
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.setDefaultTimeout(5000);
    const botao = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: typeof name === "string" }).click();
    const visivel = (texto: string) =>
      page.getByText(texto, { exact: true }).first().waitFor({ state: "visible" });
    const jogo = (nome: string) => page.locator(".game").filter({ hasText: nome }).click();
    const finalizar = async () => {
      await botao("Confirmar pagamento");
      await visivel("Conquistas");
    };
    const conta = async (email: string, senha: string) => {
      await page.locator(".profile").click();
      await botao("Sair");
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha").fill(senha);
      await botao("Entrar");
    };
    await page.goto(app.base);
    await page.getByLabel("E-mail").fill("ana@example.com");
    await page.getByLabel("Senha").fill("ana12345");
    await botao("Entrar");
    await visivel("Forza Horizon 5");
    await botao("Consoles");
    await page
      .locator("article")
      .filter({ hasText: "Xbox Series" })
      .getByRole("button", { name: "Começar a usar" })
      .click();
    await visivel("Uso iniciado");
    await botao("Encerrar");
    await visivel("Uso encerrado");
    await botao("Catálogo");
    await botao("Próximo destaque");
    await page.locator("h1").filter({ hasText: "Hollow Knight" }).waitFor();
    await botao("Favoritar Hades");
    await botao("Filtros");
    await page.getByLabel("Meus favoritos").check();
    await botao("Ver jogos");
    assert.equal(await page.locator(".game").count(), 1);
    await botao("Limpar filtros");
    await jogo("Hades");
    await botao("Reservar uma cópia por 15 min");
    await visivel("Uma cópia reservada por 15 minutos.");
    await conta("bruno@example.com", "bruno12345");
    await jogo("Hades");
    await page.locator(".options button").filter({ hasText: "PC" }).click();
    await botao("Avisar quando disponível");
    await visivel("Aviso ativado");
    await conta("ana@example.com", "ana12345");
    await botao("Reservas");
    await botao("Alugar agora");
    await botao("Adicionar ao carrinho");
    await botao("Recusar");
    await botao("Confirmar pagamento");
    await visivel("Pagamento recusado.");
    await botao("Pix");
    await finalizar();
    await botao("Avaliar");
    await botao("5/5");
    await page.locator("textarea").fill("Excelente!");
    await botao("Publicar avaliação");
    await visivel("Avaliação publicada");
    await botao("Avaliar");
    await visivel("Excelente!");
    await page.getByRole("dialog").getByRole("button", { name: "Compartilhar" }).click();
    assert.match(
      (await page.locator("dialog a").first().getAttribute("href"))!,
      /wa.me.*Excelente/,
    );
    await botao("Fechar");
    await botao("Primeira locação");
    await visivel("Copiar mensagem");
    await botao("Fechar");
    await botao("Compartilhar");
    assert.equal(await page.locator("dialog a").count(), 2);
    await botao("Fechar");
    await botao("Devolver");
    await botao("Confirmar devolução");
    await visivel("Devolução confirmada");
    await conta("bruno@example.com", "bruno12345");
    await botao("Notificações");
    await visivel("Disponível novamente");
    await botao("Marcar todas como lidas");
    await visivel("Notificações lidas");

    await page.setViewportSize({ width: 390, height: 844 });
    await botao("Idioma e moeda");
    await botao("English");
    await botao("USD");
    await botao("Done");
    await page.reload();
    await page.getByRole("heading", { name: /Game catalog/ }).waitFor();
    await page.getByRole("searchbox").fill("forza");
    await jogo("Forza");
    await page.locator(".options button").filter({ hasText: "Xbox" }).click();
    await botao("Days +");
    await visivel("$3.00");
    await botao("Add to cart");
    await botao("Keep browsing");
    await page.getByRole("searchbox").fill("Stardew");
    await jogo("Stardew");
    await botao("Copies +");
    await botao("Add to cart");
    await visivel("$4.30");
    await botao("Confirm payment");
    await visivel("Multiplatform");
    for (const width of [360, 390, 768, 980, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      for (const aba of ["Catalog", "My rentals", "Reservations", "Consoles"]) {
        await botao(aba);
        assert.ok(
          await page.evaluate("document.documentElement.scrollWidth <= innerWidth"),
          aba + " excedeu a tela de " + width,
        );
      }
    }
    assert.deepEqual(erros, []);
    console.log("Fluxo web aprovado em português e inglês, do catálogo à devolução.");
  } finally {
    await browser.close();
  }
} finally {
  await app.encerrar();
}
