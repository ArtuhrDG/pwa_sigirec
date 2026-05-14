// =============================================================================
// Instancia Singleton de Prisma Client
// =============================================================================
// Prisma 7 requiere un driver adapter para conectarse a PostgreSQL.
// Se usa @prisma/adapter-pg con el pool de conexiones de 'pg'.

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

const prisma = globalThis.__prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV === 'development') {
  globalThis.__prisma = prisma;
}

export default prisma;
