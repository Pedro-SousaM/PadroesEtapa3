# Etapa 2 · Roteiro de apresentação da Playloop

**Tempo sugerido de 5 minutos.** Instale as dependências com `npm ci` usando Node.js 24. Execute `npm run demo:web` e abra a URL exibida no terminal. Entre com `ana@example.com` e a senha `ana12345`, ou com `bruno@example.com` e `bruno12345`. Os dois perfis compartilham o estoque de um banco temporário. Para repetir a apresentação, encerre com Ctrl+C e inicie outra demonstração.

## 1. Entre, use um console e reserve o último jogo

Na tela inicial, entre com **ana@example.com** e a senha **ana12345**. Abra **Consoles**, inicie o **Xbox Series** e encerre em seguida. A fração de hora vale uma hora cheia (R$ 15,00), com controle e headset inclusos. Enquanto a sessão está aberta, outra pessoa não usa o mesmo aparelho.

Abra **Hades**, escolha **PC** e clique em **Reservar uma cópia por 15 min**. Abra **Reservas** para mostrar o horário limite.

> Cada combinação de jogo e plataforma tem seu próprio estoque. Para esta demonstração, Hades tem uma única licença de PC. A reserva segura essa cópia para Ana.

Saia pela conta e entre com **bruno@example.com** e a senha **bruno12345**. Abra Hades e selecione PC explicitamente, pois a loja sugere a versão disponível mais barata. Ative **Avisar quando disponível**. Mostre que o PS4 continua disponível.

## 2. Demonstre a transação e as regras de negócio

Saia e entre novamente como **ana@example.com**. Em **Reservas**, clique em **Alugar agora**. Mantenha um dia e uma cópia, adicione ao carrinho e selecione **Recusar**. Confirme o pagamento. A tentativa deve falhar e o carrinho deve continuar intacto.

Selecione **Pix** e confirme novamente. A locação de **R$ 5,50** abre em **Minhas locações**. O primeiro pagamento libera a conquista **Primeira locação**.

> A etapa 2 reutiliza o serviço da etapa 1 para montar a locação e calcular o total. Dentro da mesma transação, a loja verifica o estoque e solicita a autorização ao gateway simulado. Uma recusa desfaz a gravação. A aprovação transforma a reserva em locação e inicia o prazo do item.

Mostre [ServicoDaLoja.pagar](../src/application/services/servico-da-loja.ts) e [conferirEstoque](../src/domain/entities/loja.ts). A regra soma todas as cópias pedidas para a mesma plataforma e só contabiliza a reserva do cliente uma vez.

## 3. Avalie, compartilhe e confira o aviso

1. Clique em **Avaliar**, escolha cinco estrelas, escreva um comentário e publique. Reabra a avaliação. A loja permite editar a própria nota.
2. Mostre **Compartilhar** na avaliação, na locação ou na conquista. Use **Copiar mensagem** para demonstrar sem publicar nada. WhatsApp e X abrem mensagens para aprovação do usuário.
3. Abra o sino de Ana. Para uma locação de um dia, o aviso de vencimento já aparece na primeira consulta. Mostre também o e-mail simulado no terminal.
4. Em **Minhas locações**, devolva o jogo. Saia e entre como **bruno@example.com**. Abra o sino. Mostre **Disponível novamente** e marque as notificações como lidas.

> O servidor verifica os prazos a cada minuto e também ao consultar o painel. A interface atualiza o painel a cada 15 segundos. Cada item recebe um lembrete nas últimas 24 horas e é devolvido automaticamente no vencimento. Os registros no banco evitam lembretes repetidos.

## 4. Troque o idioma e a moeda

No ícone de globo, selecione **English** e **USD**. Com a cotação demonstrativa padrão de cinco reais por dólar, a diária de Hades para PC passa de R$ 5,50 para US$ 1,10. O valor contratado continua registrado em centavos de real. As preferências podem ser alteradas de forma independente.

## 5. Explique os padrões no código

| Conceito | Onde mostrar | O que destacar |
| --- | --- | --- |
| Porta de entrada | [LojaService](../src/application/ports/input/loja-service.ts) | Contrato que expõe as operações de reserva, pagamento, aviso e avaliação. |
| Adaptador de entrada | [LojaController](../src/adapters/input/loja-controller.ts) | Traduz o JSON para parâmetros e chama a porta de entrada. |
| Repository e transação | [RepositorioDaLoja](../src/application/ports/output/repositorio-da-loja.ts) e [adaptador Prisma](../src/adapters/output/persistence/repositorio-da-loja-prisma.ts) | O adaptador fornece os repositórios da etapa 1 na mesma transação SQLite. |
| Inversão de dependência | [GatewayPagamento](../src/application/ports/output/gateway-pagamento.ts) e [app.ts](../src/app.ts) | A configuração injeta um simulador. O domínio desconhece os detalhes do pagamento. |
| Observer | [Observador](../src/application/ports/output/observador.ts) e [EmailSimulado](../src/adapters/output/simuladores.ts) | A notificação interna é gravada na transação. Depois da confirmação, o serviço envia o evento aos observadores registrados. |
| Builder | [ConstrutorDeConsole](../src/domain/entities/console.ts) | Monta o console com nome, preço por hora e acessórios. |
| Strategy | [conversores](../frontend/src/loja.ts) | A preferência de moeda seleciona a função de conversão usada na exibição. |

**Para concluir**, execute `npm test`. Abra [o teste de prazos](../tests/loja.test.ts) e mostre como um relógio injetado permite verificar o fim da reserva, o lembrete único e a devolução automática em segundos. O comando `npm run test:web` repete o fluxo no navegador instalado, usando outro banco temporário.

## Limites do protótipo

A demonstração roda localmente. A entrada da loja confere e-mail e senha; as contas de demonstração estão no [README](../README.md). Não há envio externo de e-mails, captura de dados bancários, cobrança real ou consulta a cotações comerciais. O README detalha a configuração e as rotas.
