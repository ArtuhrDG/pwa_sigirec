// =============================================================================
// SIGIREC PWA - Punto de Entrada del Servidor
// =============================================================================

import app from './app.js';
import env from './config/env.js';
import prisma from './utils/prisma.js';
import { iniciarTrabajos } from './jobs/trabajoNotificaciones.js';

const iniciarServidor = async () => {
  try {
    // Verificar conexión a la base de datos
    await prisma.$connect();
    console.log('✅ Conexión a la base de datos establecida.');

    // Iniciar trabajos programados
    iniciarTrabajos();

    // Iniciar servidor HTTP
    app.listen(env.PORT, '0.0.0.0', () => {
      console.log(`🚀 SIGIREC API corriendo en http://localhost:${env.PORT}`);
      console.log(`📌 Entorno: ${env.NODE_ENV}`);
      console.log(`🌐 Frontend: ${env.FRONTEND_URL}`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error.message);
    await prisma.$disconnect();
    process.exit(1);
  }
};

// Manejo de cierre graceful
process.on('SIGINT', async () => {
  console.log('\n🛑 Cerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

iniciarServidor();
