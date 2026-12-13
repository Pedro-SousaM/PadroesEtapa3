# Roteiro de apresentação · Locadora de jogos

**Duração sugerida de 5 minutos.** Antes da apresentação, rode `npm ci` com acesso à internet. Deixe um terminal na raiz do projeto e abra os arquivos indicados abaixo. A demonstração usa um banco temporário e inicia seu próprio servidor.

## 0:00 a 0:40 · Apresente o problema

“Uma cliente quer alugar Forza Horizon 5 por dois dias e duas cópias de Stardew Valley por cinco dias. Como a diária depende da plataforma, precisamos descobrir qual versão de cada jogo ela escolheu antes de calcular o preço.”

Mostre a tabela do [README](../README.md). Pergunte quanto mudaria se ela escolhesse Forza para PC. Retome essa pergunta ao mostrar o catálogo.

## 0:40 a 1:40 · Percorra uma requisição

Use o diagrama do README e acompanhe a inclusão de um jogo.

1. Abra [LocacaoController](../src/adapters/input/locacao-controller.ts). A rota `POST /locacoes/:id/jogos` lê os dados HTTP e chama a porta de entrada [LocacaoService](../src/application/ports/input/locacao-service.ts).
2. Em [ServicoDeLocacao](../src/application/services/servico-de-locacao.ts), mostre `adicionarJogoALocacao`. O serviço consulta a locação e o jogo pelas interfaces dos repositórios, pede à entidade que inclua o jogo e salva o item.
3. Abra [app.ts](../src/app.ts). Mostre onde os repositórios Prisma são injetados. Para trocar o banco, é possível implementar as mesmas portas de saída com outra tecnologia e mudar a montagem da aplicação nesse ponto.

## 1:40 a 2:30 · Explique o cálculo

- Em [Jogo.precoDiarioPara](../src/domain/entities/jogo.ts), mostre como a plataforma determina a diária e onde uma combinação indisponível é rejeitada.
- Em [ItemLocacao](../src/domain/entities/item-locacao.ts), destaque a multiplicação de diária, dias e quantidade. Os centavos inteiros permitem somar os valores sem arredondar frações de real.
- Em [Locacao](../src/domain/entities/locacao.ts), mostre a data de criação e a soma dos subtotais em `calcularCustoTotal`.

## 2:30 a 4:10 · Faça a demonstração

```sh
npm run demo
```

Percorra a saída do terminal de cima para baixo.

| O que mostrar | O que explicar |
| --- | --- |
| Catálogo | Forza custa R$ 7,50 por dia no Xbox e R$ 5,00 no PC. Trocar para PC economizaria R$ 5,00 nos dois dias. |
| Criação e inclusões com HTTP 201 | A locação recebe ID e data. Os dois jogos pertencem à mesma locação e têm prazos diferentes. |
| Tentativa de incluir Forza no PS4 | A combinação está ausente no catálogo. A API retorna 422 e preserva os dois itens anteriores. |
| Consulta da locação | Forza custa 2 × R$ 7,50 = R$ 15,00. Stardew Valley custa 5 × 2 × R$ 3,25 = R$ 32,50. |
| Consulta do total | A API retorna 4.750 centavos. A demonstração exibe **R$ 47,50**. Com Forza no PC, o total seria R$ 42,50. |

## 4:10 a 5:00 · Mostre os testes e conclua

```sh
npm test
```

Mostre o [teste do serviço](../tests/servico-de-locacao.test.ts) que usa repositórios simulados e o [teste da API](../tests/api.test.ts) que altera uma diária no SQLite depois da locação.

“O serviço funciona com repositórios simulados e com o banco real. A diária contratada fica no item, por isso uma atualização do catálogo mantém o valor das locações anteriores. Esses testes mostram como as portas separam as regras de negócio das tecnologias externas.”

## Perguntas para revisar

**Por que guardar o preço em dois lugares?** A tabela `JogoPlataforma` guarda o preço vigente. A tabela `ItemLocacao` guarda o preço aceito naquela inclusão.

**O que acontece se o segundo jogo de um pedido for inválido?** Quando os dois itens chegam juntos, o serviço valida o pedido inteiro antes de gravá-lo. Quando chegam em requisições separadas, uma inclusão rejeitada preserva as anteriores.

**Como demonstrar a persistência depois de reiniciar?** Execute `npm run db:setup` e `npm run dev`. Use o exemplo em PowerShell do README em outro terminal, anote o ID e reinicie o servidor. Consulte `GET /locacoes/:id` com esse ID. A demonstração automática usa outro banco, descartável.
