-- CreateTable
CREATE TABLE "Reserva" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "clienteId" INTEGER NOT NULL,
    "jogoId" INTEGER NOT NULL,
    "plataformaId" INTEGER NOT NULL,
    "expiraEm" DATETIME NOT NULL,
    CONSTRAINT "Reserva_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Reserva_jogoId_plataformaId_fkey" FOREIGN KEY ("jogoId", "plataformaId") REFERENCES "JogoPlataforma" ("jogoId", "plataformaId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "locacaoId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "metodo" TEXT NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "comprovante" TEXT NOT NULL,
    "pagoEm" DATETIME NOT NULL,
    CONSTRAINT "Pagamento_locacaoId_fkey" FOREIGN KEY ("locacaoId") REFERENCES "Locacao" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Avaliacao" (
    "clienteId" INTEGER NOT NULL,
    "jogoId" INTEGER NOT NULL,
    "nota" INTEGER NOT NULL,
    "comentario" TEXT NOT NULL,
    "data" DATETIME NOT NULL,

    PRIMARY KEY ("clienteId", "jogoId"),
    CONSTRAINT "Avaliacao_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Avaliacao_jogoId_fkey" FOREIGN KEY ("jogoId") REFERENCES "Jogo" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notificacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "clienteId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "jogoId" INTEGER,
    "plataformaId" INTEGER,
    "locacaoId" INTEGER,
    "data" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Notificacao_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Aviso" (
    "clienteId" INTEGER NOT NULL,
    "jogoId" INTEGER NOT NULL,
    "plataformaId" INTEGER NOT NULL,

    PRIMARY KEY ("clienteId", "jogoId", "plataformaId"),
    CONSTRAINT "Aviso_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Aviso_jogoId_plataformaId_fkey" FOREIGN KEY ("jogoId", "plataformaId") REFERENCES "JogoPlataforma" ("jogoId", "plataformaId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ItemLocacao" (
    "venceEm" DATETIME,
    "devolvido" BOOLEAN NOT NULL DEFAULT false,
    "lembrado" BOOLEAN NOT NULL DEFAULT false,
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
INSERT INTO "new_ItemLocacao" ("dias", "id", "jogoId", "locacaoId", "plataformaId", "precoDiarioCentavos", "quantidade") SELECT "dias", "id", "jogoId", "locacaoId", "plataformaId", "precoDiarioCentavos", "quantidade" FROM "ItemLocacao";
DROP TABLE "ItemLocacao";
ALTER TABLE "new_ItemLocacao" RENAME TO "ItemLocacao";
CREATE INDEX "ItemLocacao_locacaoId_idx" ON "ItemLocacao"("locacaoId");
CREATE INDEX "ItemLocacao_venceEm_idx" ON "ItemLocacao"("venceEm");
CREATE TABLE "new_JogoPlataforma" (
    "estoque" INTEGER NOT NULL DEFAULT 2,
    "jogoId" INTEGER NOT NULL,
    "plataformaId" INTEGER NOT NULL,
    "precoDiarioCentavos" INTEGER NOT NULL,

    PRIMARY KEY ("jogoId", "plataformaId"),
    CONSTRAINT "JogoPlataforma_jogoId_fkey" FOREIGN KEY ("jogoId") REFERENCES "Jogo" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "JogoPlataforma_plataformaId_fkey" FOREIGN KEY ("plataformaId") REFERENCES "Plataforma" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_JogoPlataforma" ("jogoId", "plataformaId", "precoDiarioCentavos") SELECT "jogoId", "plataformaId", "precoDiarioCentavos" FROM "JogoPlataforma";
DROP TABLE "JogoPlataforma";
ALTER TABLE "new_JogoPlataforma" RENAME TO "JogoPlataforma";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Reserva_clienteId_jogoId_plataformaId_key" ON "Reserva"("clienteId", "jogoId", "plataformaId");

-- CreateIndex
CREATE UNIQUE INDEX "Pagamento_comprovante_key" ON "Pagamento"("comprovante");

-- CreateIndex
CREATE INDEX "Notificacao_clienteId_idx" ON "Notificacao"("clienteId");
