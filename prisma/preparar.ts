import { criarPrisma } from "../src/infrastructure/database/prisma.js";

// No Windows, a migração do Prisma precisa que o arquivo SQLite já exista.
const prisma = criarPrisma();
await prisma.$connect();
await prisma.$disconnect();
