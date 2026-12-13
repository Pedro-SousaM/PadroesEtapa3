# Playloop · Locadora de jogos digitais

Atividade de arquitetura hexagonal em TypeScript com React, Express, Prisma e SQLite. A etapa 1 contém o núcleo de locações e a API. A etapa 2 acrescenta uma loja web com login, consoles no salão, reservas, pagamento simulado, avaliações, compartilhamento, alertas, idiomas e moedas. A versão inicial foi preservada na tag local `etapa-1`.

## Apresentar a etapa 2

Use Node.js 24 com npm. Na raiz do projeto, execute os comandos abaixo.

```sh
npm ci
npm run demo:web
```

Abra o endereço impresso no terminal. Esse comando inicia a loja com um SQLite temporário em uma porta livre. Encerre com Ctrl+C e repita `npm run demo:web` para começar de novo. O [roteiro da etapa 2](docs/etapa-2.md) mostra como usar os dois perfis e relacionar cada operação às portas e aos adaptadores.

**Escopo acadêmico.** A loja pede e-mail e senha. As contas de demonstração são `ana@example.com` / `ana12345` e `bruno@example.com` / `bruno12345`. Pix e cartão são simulados. Os e-mails aparecem no terminal e a publicação nas redes depende de confirmação do usuário. A loja roda no computador local.

![Tela da loja com o destaque de Forza Horizon 5 e o catálogo](docs/catalogo.jpg)

## Reproduzir o exemplo da etapa 1

Execute `npm run demo` para fazer o seguinte pedido por HTTP em um banco temporário.

| Jogo | Plataforma | Diária | Dias | Quantidade | Subtotal |
| --- | --- | ---: | ---: | ---: | ---: |
| Forza Horizon 5 | Xbox | R$ 7,50 | 2 | 1 | R$ 15,00 |
| Stardew Valley | PC | R$ 3,25 | 5 | 2 | R$ 32,50 |
| **Total** | | | | | **R$ 47,50** |

O [roteiro de apresentação](docs/roteiro-apresentacao.md) indica o que mostrar no terminal e quais trechos do código explicam cada resultado.

## Executar a loja e a API com persistência

Depois de instalar as dependências, execute o preparo do banco e inicie o servidor.

```sh
npm run db:setup
npm run dev
```

Abra [a loja](http://127.0.0.1:3000/). O Express também serve [o catálogo em JSON](http://127.0.0.1:3000/jogos) e [os perfis](http://127.0.0.1:3000/clientes). O banco padrão é `dev.db` na raiz do projeto. O comando `db:setup` aplica as migrações e inclui os dados de exemplo ausentes. Pode ser repetido sem apagar locações. O comando `dev` compila o React ao iniciar e observa o backend. Para refletir mudanças na interface, rode `npm run build:web` e atualize a página.

Para personalizar a configuração, copie `.env.example` para `.env` e ajuste `DATABASE_URL`, `PORT` ou `COTACAO_USD` (reais por dólar, padrão 5). A instalação já gera o cliente Prisma. Após alterar o esquema, use `npm run db:migrate -- --name nome_da_mudanca` e `npm run db:generate`.

## Contrato HTTP

Envie objetos JSON com `Content-Type: application/json`. IDs, dias e quantidades são inteiros positivos. Todos os valores monetários da API são inteiros em centavos de real.

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/clientes` | IDs e nomes dos clientes cadastrados |
| POST | `/cadastro` | Cria um cliente com `nome`, `email`, `telefone` e `senha`, e abre uma sessão |
| POST | `/sessao` | Entra com `email` e `senha` |
| GET | `/sessao` | Cliente da sessão. Envie `Authorization: Bearer` |
| DELETE | `/sessao` | Encerra a sessão |
| GET | `/jogos` | Jogos, plataformas compatíveis e diárias |
| GET | `/consoles` | Consoles do salão, acessórios, preço por hora e ocupação |
| GET | `/clientes/:id/usos` | Usos daquele cliente no salão |
| POST | `/usos` | Inicia um uso com `clienteId` e `consoleId` |
| POST | `/usos/:id/encerramento` | Encerra o uso e cobra a hora ou fração |
| POST | `/locacoes` | Cria uma locação com `clienteId` e uma lista opcional de `itens` |
| POST | `/locacoes/:id/jogos` | Adiciona um item e retorna a locação atualizada |
| GET | `/locacoes` | Lista as locações, da mais recente para a mais antiga |
| GET | `/locacoes/:id` | Consulta a data, o cliente, os itens, os subtotais e o total |
| GET | `/locacoes/:id/total` | Retorna `locacaoId` e `totalCentavos` |
| GET | `/clientes/:id/painel` | Estoque por plataforma, reservas, jogos pagos, conquistas, avisos, avaliações e cotação |
| POST | `/reservas` | Reserva uma cópia com `clienteId`, `jogoId` e `plataformaId` |
| DELETE | `/clientes/:id/reservas/:reservaId` | Cancela a reserva do titular |
| POST | `/checkout` | Cria e paga uma locação com `clienteId`, `itens` e `metodo` |
| POST | `/locacoes/:id/pagamentos` | Paga um pedido existente com `clienteId` e `metodo` |
| POST | `/clientes/:id/itens/:itemId/devolucao` | Devolve todas as cópias daquele item |
| POST | `/jogos/:id/avaliacoes` | Publica ou atualiza uma avaliação com `clienteId`, `nota` e `comentario` opcional |
| GET | `/jogos/:id/avaliacoes` | Lista notas e comentários |
| GET | `/jogos/:id/media` | Informa média e número de avaliações |
| POST | `/avisos` | Usa os campos da reserva e `ativo` booleano para ativar ou cancelar o aviso de disponibilidade |
| POST | `/clientes/:id/notificacoes/lidas` | Marca as notificações do cliente como lidas |

### Exemplo no PowerShell

Com a API em execução, abra um segundo terminal. O exemplo usa o ID que o servidor devolver.

```powershell
$base = "http://127.0.0.1:3000"
$json = "application/json"
$locacao = Invoke-RestMethod -Method Post -Uri "$base/locacoes" -ContentType $json -Body '{"clienteId":1}'
$rota = "$base/locacoes/$($locacao.id)"
Invoke-RestMethod -Method Post -Uri "$rota/jogos" -ContentType $json -Body '{"jogoId":1,"plataformaId":1,"dias":2}'
Invoke-RestMethod -Method Post -Uri "$rota/jogos" -ContentType $json -Body '{"jogoId":2,"plataformaId":2,"dias":5,"quantidade":2}'
Invoke-RestMethod -Uri "$rota/total"
```

O campo `totalCentavos` deve valer `4750`. Para criar a locação completa em uma única requisição, envie o corpo abaixo para `POST /locacoes`.

```json
{
  "clienteId": 1,
  "itens": [
    { "jogoId": 1, "plataformaId": 1, "dias": 2 },
    { "jogoId": 2, "plataformaId": 2, "dias": 5, "quantidade": 2 }
  ]
}
```

### Regras e decisões

- O servidor registra a data de criação e a devolve em ISO 8601, em UTC. A locação pode começar vazia para permitir inclusões posteriores.
- Cada inclusão gera um item. A quantidade padrão é 1. O subtotal é a diária da combinação jogo/plataforma multiplicada pelos dias e pela quantidade.
- A diária vem do catálogo e fica gravada no item. Uma mudança de preço só afeta inclusões futuras.
- Na criação com vários itens, o serviço valida todos antes da gravação. O Prisma salva a locação e seus itens em uma única operação transacional.
- A API retorna `400` para entradas malformadas, `401` para senha ou sessão inválidas, `404` para clientes, jogos, consoles ou locações inexistentes e `422` para violações das regras de negócio, como um jogo indisponível na plataforma escolhida. A resposta contém o campo `erro`.
- A loja web identifica o cliente pela senha. A API de locações da etapa 1 continua recebendo `clienteId`, como no contrato original.
- Cada console do salão tem preço por hora e um conjunto de acessórios. Qualquer fração de hora conta como hora cheia. Um console atende uma pessoa por vez, e cada cliente usa um console por vez. O preço da hora fica gravado no uso.
- Na etapa 2, os pedidos da API original ficam abertos até o pagamento. Só pedidos pagos ocupam licenças e permitem avaliar o jogo. A operação `/checkout` faz a criação e o pagamento juntos. Os métodos aceitos são `pix`, `cartao` e `recusar` para testar a rejeição.
- A reserva dura 15 minutos e dá prioridade para uma cópia por perfil, jogo e plataforma. O pagamento usa a reserva do próprio cliente automaticamente. O prazo de cada item é de 1 a 365 dias de 24 horas a partir da aprovação. A devolução antecipada libera as cópias sem alterar o valor pago.
- Cada cliente pode manter uma avaliação por jogo alugado, de 1 a 5 estrelas e até 500 caracteres. O navegador salva a preferência de idioma, a moeda, a sessão e os favoritos. O carrinho é temporário e se esvazia ao sair ou atualizar a página.

## Arquitetura hexagonal

```mermaid
flowchart LR
  HTTP["LocacaoController · Express"] --> Entrada["LocacaoService"]
  Servico["ServicoDeLocacao"] -. implementa .-> Entrada
  Servico --> Dominio["Locacao · ItemLocacao · Jogo · Plataforma · Cliente"]
  Servico --> Saida["Interfaces dos repositórios"]
  Prisma["Repositórios Prisma"] -. implementam .-> Saida
  Prisma --> SQLite[(SQLite)]
  Web["React"] --> Adaptador["LojaController · Express"]
  Adaptador --> Loja["LojaService"]
  Aplicacao["ServicoDaLoja"] -. implementa .-> Loja
  Aplicacao --> Servico
  Aplicacao --> Saida
  Aplicacao --> Externos["GatewayPagamento · Observador"]
  Simuladores["PagamentoSimulado · EmailSimulado"] -. implementam .-> Externos
```

As setas mostram as dependências do código. O [domínio](src/domain/entities) contém as regras de preço e cálculo, inclusive a hora ou fração do console. O [serviço](src/application/services/servico-de-locacao.ts) coordena os casos de uso por meio das [portas](src/application/ports). O [controlador](src/adapters/input/locacao-controller.ts) traduz o HTTP e os [repositórios](src/adapters/output/persistence) convertem registros do banco em entidades. [ServicoDeAcesso](src/application/services/servico-de-acesso.ts) confere a senha por um cofre injetado, e [ServicoDeConsole](src/application/services/servico-de-console.ts) inicia e encerra o uso no salão. O arquivo [src/app.ts](src/app.ts) conecta as implementações às interfaces por injeção de dependências.

## Verificação

| Comando | Finalidade |
| --- | --- |
| `npm test` | Executa os testes de domínio, serviço e integração HTTP com SQLite temporário |
| `npm run test:web` | Testa o fluxo pelo navegador com Playwright. Usa Edge no Windows e Chrome nos demais sistemas. Para selecionar outro canal instalado, defina `BROWSER_CHANNEL` |
| `npm run typecheck` | Verifica os tipos da aplicação, dos scripts e dos testes |
| `npm run build` | Compila a aplicação em `dist/` |
| `npm start` | Executa a versão compilada com o banco preparado por `db:setup` |

## Créditos visuais

As capas e os destaques em `frontend/public/capas` usam imagens promocionais distribuídas pelo Steam para [Forza Horizon 5](https://store.steampowered.com/app/1551360/), [Stardew Valley](https://store.steampowered.com/app/413150/), [Hollow Knight](https://store.steampowered.com/app/367520/), [Hades](https://store.steampowered.com/app/1145360/), [Celeste](https://store.steampowered.com/app/504230/), [Cuphead](https://store.steampowered.com/app/268910/), [Dead Cells](https://store.steampowered.com/app/588650/) e [Ori and the Will of the Wisps](https://store.steampowered.com/app/1057090/). As imagens pertencem aos respectivos titulares. Os preços e o estoque são fictícios.
