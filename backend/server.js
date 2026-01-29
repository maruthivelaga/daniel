/**
 * Main Express Server
 * Production-grade API server for coding platform
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const logger = require('./utils/logger');

// Import routes
const problemsRouter = require('./routes/problems');
const submissionsRouter = require('./routes/submissions');
const usersRouter = require('./routes/users');
const adminRouter = require('./routes/admin');
const contestsRouter = require('./routes/contests');
const discussionsRouter = require('./routes/discussions');
const scraperRouter = require('./routes/scraper');
const profileRouter = require('./routes/profile');
const socialRouter = require('./routes/social');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});

// Routes
app.use('/api/problems', problemsRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/users', usersRouter);
app.use('/api/admin', adminRouter);
app.use('/api/contests', contestsRouter);
app.use('/api/discussions', discussionsRouter);
app.use('/api/scraper', scraperRouter);
app.use('/api/profile', profileRouter);
app.use('/api/social', socialRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Connect to MongoDB
async function connectDB() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform';
    
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    logger.info('✓ Connected to MongoDB');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// Start server
async function start() {
  try {
    // Connect to database
    await connectDB();
    
    // Initialize judge system (build Docker images)
    logger.info('Initializing judge system...');
    try {
      const judgeService = require('./judge');
      await judgeService.initialize();
      logger.info('✓ Judge system initialized');
    } catch (judgeError) {
      logger.warn('⚠ Judge system initialization failed (Docker not running?)');
      logger.warn('  Server will start but code execution will be unavailable');
      logger.warn('  Error:', judgeError.message);
    }
    
    // Start HTTP server
    app.listen(PORT, () => {
      logger.info(`✓ Server running on http://localhost:${PORT}`);
      logger.info(`✓ Frontend should connect to http://localhost:${PORT}/api`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});

// Start the server
start();

module.exports = app;
