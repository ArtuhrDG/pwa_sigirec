// =============================================================================
// Instancia Singleton de Prisma Client
// =============================================================================
// Evita crear múltiples instancias durante el desarrollo con hot-reload

import { PrismaClient } from '@prisma/client';

const prisma = globalThis.__prisma || new PrismaClient();

if (process.env.NODE_ENV === 'development') {
  globalThis.__prisma = prisma;
}

export default prisma;
