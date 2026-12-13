-- CreateTable
CREATE TABLE "Cliente" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Jogo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "titulo" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Plataforma" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "JogoPlataforma" (
    "jogoId" INTEGER NOT NULL,
    "plataformaId" INTEGER NOT NULL,
    "precoDiarioCentavos" INTEGER NOT NULL,

    PRIMARY KEY ("jogoId", "plataformaId"),
    CONSTRAINT "JogoPlataforma_jogoId_fkey" FOREIGN KEY ("jogoId") REFERENCES "Jogo" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "JogoPlataforma_plataformaId_fkey" FOREIGN KEY ("plataformaId") REFERENCES "Plataforma" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Locacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "data" DATETIME NOT NULL,
    "clienteId" INTEGER NOT NULL,
    CONSTRAINT "Locacao_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemLocacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "locacaoId" INTEGER NOT NULL,
    "jogoId" INTEGER NOT NULL,
    "plataformaId" INTEGER NOT NULL,
    "dias" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "precoDiarioCentavos" INTEGER NOT NULL,
    CONSTRAINT "ItemLocacao_locacaoId_fkey" FOREIGN KEY ("locacaoId") REFERENCES "Locacao" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ItemLocacao_jogoId_plataformaId_fkey" FOREIGN KEY ("jogoId", "plataformaId") REFERENCES "JogoPlataforma" ("jogoId", "plataformaId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_email_key" ON "Cliente"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Plataforma_nome_key" ON "Plataforma"("nome");

-- CreateIndex
CREATE INDEX "ItemLocacao_locacaoId_idx" ON "ItemLocacao"("locacaoId");
