// =============================================================================
// SIGIREC PWA - Configuración de la Aplicación Express
// =============================================================================

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import routes from './routes/index.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// =============================================================================
// Middlewares de Seguridad
// =============================================================================

// Headers de seguridad HTTP
app.use(helmet());

// CORS - Permitir peticiones desde el frontend de forma flexible en desarrollo
app.use(
  cors({
    origin: (origin, callback) => {
      // En desarrollo, permitir cualquier origen para facilitar localtunnel, IPs locales y el puerto de preview (4173)
      if (!origin || env.NODE_ENV === 'development') {
        callback(null, true);
      } else {
        // En producción, restringir al dominio oficial del frontend
        if (origin === env.FRONTEND_URL) {
          callback(null, true);
        } else {
          callback(new Error('No permitido por CORS'));
        }
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// =============================================================================
// Middlewares de Parsing
// =============================================================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// =============================================================================
// Logging (solo en desarrollo)
// =============================================================================

if (env.isDev) {
  app.use(morgan('dev'));
}

// =============================================================================
// Rutas
// =============================================================================

app.use('/api', routes);

// Ruta raíz informativa
app.get('/', (req, res) => {
  res.json({
    aplicacion: 'SIGIREC PWA API',
    version: '1.0.0',
    documentacion: '/api/health',
  });
});

// =============================================================================
// Manejo de Errores
// =============================================================================

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
});

// Error handler global
app.use(errorHandler);

export default app;
