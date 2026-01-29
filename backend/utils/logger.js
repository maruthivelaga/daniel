/**
 * WINSTON LOGGER CONFIGURATION
 * 
 * Production-grade logging with:
 * - Structured JSON logs (machine-readable)
 * - Log levels (error, warn, info, debug)
 * - File rotation (prevent disk fill-up)
 * - Contextual metadata (request IDs, user IDs)
 */

const winston = require('winston');
const path = require('path');

// ========== LOG LEVELS ==========
/**
 * error: Application errors, exceptions
 * warn: Warnings, deprecated usage, potential issues
 * info: General application flow (startup, shutdown, major operations)
 * debug: Detailed debugging information (disabled in production)
 */

// ========== FORMAT ==========
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),  // Include stack traces
  winston.format.json()  // Machine-readable JSON
);

// ========== TRANSPORTS ==========
const transports = [
  // Console output (for development, Docker logs)
  new winston.transports.Console({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        if (Object.keys(meta).length > 0) {
          msg += ` ${JSON.stringify(meta)}`;
        }
        return msg;
      })
    )
  }),
  
  // File output: All logs
  new winston.transports.File({
    filename: path.join(__dirname, '../../logs/combined.log'),
    level: 'info',
    format: logFormat,
    maxsize: 10485760,  // 10MB
    maxFiles: 5  // Keep 5 rotated files
  }),
  
  // File output: Error logs only
  new winston.transports.File({
    filename: path.join(__dirname, '../../logs/error.log'),
    level: 'error',
    format: logFormat,
    maxsize: 10485760,
    maxFiles: 5
  })
];

// ========== LOGGER INSTANCE ==========
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  transports,
  
  // Don't exit on uncaught exceptions (let PM2 handle restarts)
  exitOnError: false
});

// ========== HELPER METHODS ==========

/**
 * Log with request context (for API calls)
 */
logger.logRequest = (req, message, meta = {}) => {
  logger.info(message, {
    requestId: req.id,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userId: req.user?.id,
    ...meta
  });
};

/**
 * Log scraper activity
 */
logger.logScrape = (problemId, status, meta = {}) => {
  logger.info('Scrape activity', {
    component: 'scraper',
    problemId,
    status,
    ...meta
  });
};

/**
 * Log judge execution
 */
logger.logJudge = (submissionId, verdict, meta = {}) => {
  logger.info('Judge execution', {
    component: 'judge',
    submissionId,
    verdict,
    ...meta
  });
};

module.exports = logger;
