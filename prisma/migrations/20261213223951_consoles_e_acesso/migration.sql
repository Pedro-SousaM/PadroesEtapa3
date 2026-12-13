-- CreateTable
CREATE TABLE "Console" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "precoHoraCentavos" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Acessorio" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "consoleId" INTEGER NOT NULL,
    CONSTRAINT "Acessorio_consoleId_fkey" FOREIGN KEY ("consoleId") REFERENCES "Console" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UsoConsole" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "clienteId" INTEGER NOT NULL,
    "consoleId" INTEGER NOT NULL,
    "inicio" DATETIME NOT NULL,
    "fim" DATETIME,
    "horas" INTEGER,
    "precoHoraCentavos" INTEGER NOT NULL,
    CONSTRAINT "UsoConsole_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "UsoConsole_consoleId_fkey" FOREIGN KEY ("consoleId") REFERENCES "Console" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Sessao" (
    "token" TEXT NOT NULL PRIMARY KEY,
    "clienteId" INTEGER NOT NULL,
    "criadaEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Sessao_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Console_nome_key" ON "Console"("nome");

-- CreateIndex
CREATE INDEX "Acessorio_consoleId_idx" ON "Acessorio"("consoleId");

-- CreateIndex
CREATE INDEX "UsoConsole_clienteId_idx" ON "UsoConsole"("clienteId");

-- CreateIndex
CREATE INDEX "UsoConsole_consoleId_idx" ON "UsoConsole"("consoleId");

-- CreateIndex
CREATE INDEX "Sessao_clienteId_idx" ON "Sessao"("clienteId");
