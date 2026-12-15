
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./config/logger');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const notesRoutes = require('./routes/notesRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notes', notesRoutes);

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
