
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./config/logger');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const notesRoutes = require('./routes/notesRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

const localFrontendOrigins = process.env.NODE_ENV === 'production'
  ? []
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const configuredFrontendOrigins = (process.env.FRONTEND_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedFrontendOrigins = new Set([
  ...localFrontendOrigins,
  ...configuredFrontendOrigins,
]);

app.disable('x-powered-by');
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedFrontendOrigins.has(origin));
  },
}));
app.use(express.json());
app.use(pinoHttp({
  logger,
  serializers: {
    req: logger.serializeRequest,
  },
}));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/categories', categoryRoutes);

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Notes App API is running!',
  });
});

// Handle undefined routes
app.use((req, res, next) => {
  const error = new Error('Route not found.');
  error.statusCode = 404;
  next(error);
});

// Global error handler (must be registered last)
app.use(errorHandler);

module.exports = app;
