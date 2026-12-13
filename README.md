# Locadora de jogos digitais

Etapa 1 da atividade de arquitetura hexagonal em TypeScript. A API registra uma locação para um cliente, aceita jogos de várias plataformas e calcula o total a partir das diárias, dos prazos e das quantidades.

## Demonstração rápida

Use Node.js 24 com npm. Na raiz do projeto, execute os comandos abaixo.

```sh
npm ci
npm run demo
```

A demonstração inicia a API em uma porta livre, usa um banco SQLite temporário e encerra ambos ao terminar. Ela faz requisições HTTP reais e pode ser repetida sem alterar as locações do banco local.

| Jogo | Plataforma | Diária | Dias | Quantidade | Subtotal |
| --- | --- | ---: | ---: | ---: | ---: |
| Forza Horizon 5 | Xbox | R$ 7,50 | 2 | 1 | R$ 15,00 |
| Stardew Valley | PC | R$ 3,25 | 5 | 2 | R$ 32,50 |
| **Total** | | | | | **R$ 47,50** |

O [roteiro de apresentação](docs/roteiro-apresentacao.md) indica o que mostrar no terminal e quais trechos do código explicam cada resultado.

## Executar a API com persistência

Depois de instalar as dependências, execute o preparo do banco e inicie o servidor.

```sh
npm run db:setup
npm run dev
```

Abra [o catálogo](http://127.0.0.1:3000/jogos) ou [a lista de clientes](http://127.0.0.1:3000/clientes). O banco padrão é `dev.db` na raiz do projeto. O comando `db:setup` aplica as migrações e inclui os dados de exemplo ausentes. Pode ser repetido sem apagar locações.

Para personalizar a configuração, copie `.env.example` para `.env` e ajuste `DATABASE_URL` ou `PORT`. A instalação já gera o cliente Prisma. Após alterar o esquema, use `npm run db:migrate -- --name nome_da_mudanca` e `npm run db:generate`.

## Contrato HTTP

Envie objetos JSON com `Content-Type: application/json`. IDs, dias e quantidades são inteiros positivos. Todos os valores monetários da API são inteiros em centavos de real.

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/clientes` | IDs e nomes dos clientes cadastrados |
| GET | `/jogos` | Jogos, plataformas compatíveis e diárias |
| POST | `/locacoes` | Cria uma locação com `clienteId` e uma lista opcional de `itens` |
| POST | `/locacoes/:id/jogos` | Adiciona um item e retorna a locação atualizada |
| GET | `/locacoes` | Lista as locações, da mais recente para a mais antiga |
| GET | `/locacoes/:id` | Consulta a data, o cliente, os itens, os subtotais e o total |
| GET | `/locacoes/:id/total` | Retorna `locacaoId` e `totalCentavos` |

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
- A API retorna `400` para entradas malformadas, `404` para clientes, jogos ou locações inexistentes e `422` para violações das regras de negócio, como um jogo indisponível na plataforma escolhida. A resposta contém o campo `erro`.
- O protótipo usa clientes e jogos previamente cadastrados. As senhas de demonstração são aleatórias e persistidas como hashes. Autenticação, uso de consoles e recursos da etapa opcional ficam fora do módulo de locações.

## Arquitetura hexagonal

```mermaid
flowchart LR
  HTTP["LocacaoController · Express"] --> Entrada["LocacaoService"]
  Servico["ServicoDeLocacao"] -. implementa .-> Entrada
  Servico --> Dominio["Locacao · ItemLocacao · Jogo · Plataforma · Cliente"]
  Servico --> Saida["Interfaces dos repositórios"]
  Prisma["Repositórios Prisma"] -. implementam .-> Saida
  Prisma --> SQLite[(SQLite)]
```

As setas mostram as dependências do código. O [domínio](src/domain/entities) contém as regras de preço e cálculo. O [serviço](src/application/services/servico-de-locacao.ts) coordena os casos de uso por meio das [portas](src/application/ports). O [controlador](src/adapters/input/locacao-controller.ts) traduz o HTTP e os [repositórios](src/adapters/output/persistence) convertem registros do banco em entidades. O arquivo [src/app.ts](src/app.ts) conecta as implementações às interfaces por injeção de dependências.

## Verificação

| Comando | Finalidade |
| --- | --- |
| `npm test` | Executa os testes de domínio, serviço e integração HTTP com SQLite temporário |
| `npm run typecheck` | Verifica os tipos da aplicação, dos scripts e dos testes |
| `npm run build` | Compila a aplicação em `dist/` |
| `npm start` | Executa a versão compilada com o banco preparado por `db:setup` |
