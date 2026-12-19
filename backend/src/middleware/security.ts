import express from 'express';
import crypto from 'crypto';
import type { CorsOptions } from 'cors';

/**
 * Phase-0 security middleware (redesign-v4).
 * - Admin endpoints require `Authorization: Bearer <ADMIN_API_TOKEN>`.
 *   Fails closed (503) when the token is not configured.
 * - CORS is restricted to the site's own origins.
 * - Simple in-memory rate limiting for public POST endpoints.
 * - Baseline security headers on every response.
 */

const DEFAULT_ALLOWED_ORIGINS = [
  'https://maruthitoolings.in',
  'https://www.maruthitoolings.in',
  'https://maruthitools-1.onrender.com',
  'https://maruthitools.onrender.com',
  'http://localhost:5173',
  'http://localhost:5000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5000',
];

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    const configured = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    const allowed = configured.length ? configured : DEFAULT_ALLOWED_ORIGINS;
    // Same-origin / non-browser requests have no Origin header — allow them;
    // cross-origin browser requests must be on the allowlist.
    if (!origin || allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    }
  },
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export const requireAdmin: express.RequestHandler = (req, res, next) => {
  const token = process.env.ADMIN_API_TOKEN;
  if (!token) {
    return res.status(503).json({
      message: 'Admin access is not configured on this server.',
    });
  }
  const header = req.get('authorization') || '';
  const presented = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!presented || !timingSafeEqual(presented, token)) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  next();
};

interface Bucket {
  count: number;
  resetAt: number;
}

export function rateLimit(maxRequests: number, windowMs: number): express.RequestHandler {
  const buckets = new Map<string, Bucket>();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > maxRequests) {
      return res.status(429).json({
        message: 'Too many submissions. Please wait a few minutes and try again.',
      });
    }
    next();
  };
}

export const securityHeaders: express.RequestHandler = (_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  next();
};
