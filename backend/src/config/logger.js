const pino = require('pino');

const sensitivePaths = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["proxy-authorization"]',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.password_hash',
  '*.currentPassword',
  '*.newPassword',
  '*.confirmNewPassword',
  '*.token',
  '*.tokenVersion',
  '*.jwt',
  '*.secret',
];

const serializeRequest = (request) => {
  const serializedRequest = pino.stdSerializers.req(request);

  if (typeof serializedRequest.url === 'string') {
    serializedRequest.url = serializedRequest.url.split('?')[0];
  }
  delete serializedRequest.query;

  return serializedRequest;
};

const createLogger = (destination) => {
  const options = {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    redact: {
      paths: sensitivePaths,
      censor: '[REDACTED]',
    },
  };

  if (!destination && process.env.NODE_ENV !== 'production') {
    options.transport = {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    };
  }

  return pino(options, destination);
};

const logger = createLogger();

module.exports = logger;
module.exports.createLogger = createLogger;
module.exports.serializeRequest = serializeRequest;