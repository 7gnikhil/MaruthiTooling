import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import process from 'process';
import mongoose from 'mongoose';
import {
  createInquiryHandler,
  getInquiriesHandler,
  createApplicationHandler,
  getApplicationsHandler,
  getApplicationResumeHandler,
} from './controllers/data.controller.js';
import { getCareersHandler, createCareerHandler, deleteCareerHandler } from './controllers/career.controller.js';
import { connectDB } from './config/db.js';
import { corsOptions, requireAdmin, rateLimit, securityHeaders } from './middleware/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local .env if present, otherwise load environment variables from host (Render/Vercel)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// Public form submissions: generous for humans, hostile to bots.
const formRateLimit = rateLimit(10, 15 * 60 * 1000);

// ── Health Check (for Render automated checks) ──────────────────
// Reports database state honestly: a paused/unreachable MongoDB shows up
// as "degraded" instead of a false "ok".
app.get('/api/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    database: dbConnected ? 'connected' : 'not connected',
    timestamp: new Date().toISOString(),
  });
});

// ── Inquiry / Contact Messages (MongoDB) ────────────────────────
// POST is the public RFQ/contact form. GET exposes customer PII and is
// admin-only (Bearer ADMIN_API_TOKEN).
app.post('/api/inquiry', formRateLimit, createInquiryHandler);
app.get('/api/inquiry', requireAdmin, getInquiriesHandler);

// ── Career Applications (MongoDB) ───────────────────────────────
// POST is the public application form. Listing applications and
// downloading resumes expose candidate PII — admin-only.
app.post('/api/applications', formRateLimit, createApplicationHandler);
app.get('/api/applications', requireAdmin, getApplicationsHandler);
app.get('/api/applications/:id/resume', requireAdmin, getApplicationResumeHandler);

// ── Careers Job Listings ────────────────────────────────────────
// Public read; create/delete are admin-only.
app.get('/api/careers', getCareersHandler);
app.post('/api/careers', requireAdmin, createCareerHandler);
app.delete('/api/careers/:id', requireAdmin, deleteCareerHandler);

// Unknown API routes answer JSON 404 (never the SPA HTML).
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API route not found.' });
});

// ── Serve frontend build if exists, else API landing page ──────
const clientBuildPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      status: 'online',
      service: 'Maruthi Toolings Backend API',
      endpoints: ['/api/inquiry', '/api/applications', '/api/careers', '/api/health']
    });
  });
}

// ── Start Express Server Immediately for Render ─────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);

  // Connect to MongoDB asynchronously after port binding
  connectDB();
});
