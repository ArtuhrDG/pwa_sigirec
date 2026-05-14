// =============================================================================
// SIGIREC PWA - Configuración de la Aplicación Express
// =============================================================================

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import env from './config/env.js';
import routes from './routes/index.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// =============================================================================
// Middlewares de Seguridad
// =============================================================================

// Headers de seguridad HTTP
app.use(helmet());

// CORS - Permitir peticiones desde el frontend
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate Limiter general (100 peticiones por 15 minutos por IP)
const limiterGeneral = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    mensaje: 'Demasiadas peticiones. Intente más tarde.',
  },
});
app.use('/api', limiterGeneral);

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
