import express from 'express';
import InquiryModel from '../models/inquiry.model.js';
import ApplicationModel from '../models/application.model.js';
import { sendInquiryAlert, sendApplicationAlert } from '../mail.js';

// ── Validation helpers (Phase-0 hardening) ──────────────────────
const sanitize = (text: unknown, maxLen: number): string => {
  if (text == null) return '';
  return String(text).replace(/<[^>]*>?/gm, '').trim().slice(0, maxLen);
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isValidEmail = (email: string) => EMAIL_RE.test(email) && email.length <= 254;

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB, matches the frontend checks

const DRAWING_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/octet-stream', // CAD files (DWG/DXF/STEP) often arrive as octet-stream
  'application/acad',
  'image/vnd.dwg',
  'application/step',
]);

const RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/** Returns decoded byte length, or -1 when the payload is not valid Base64. */
const base64ByteLength = (data: string): number => {
  if (!/^[A-Za-z0-9+/=\s]+$/.test(data)) return -1;
  return Buffer.byteLength(data.replace(/\s/g, ''), 'base64');
};

const safeFileName = (name: unknown, fallback: string): string => {
  const base = String(name || '').split(/[\\/]/).pop() || '';
  const cleaned = base.replace(/[^\w.\- ]/g, '').trim().slice(0, 120);
  return cleaned || fallback;
};

/** Honeypot: bots fill the hidden "website" field; humans never see it. */
const isHoneypotTripped = (body: Record<string, unknown>) =>
  typeof body.website === 'string' && body.website.trim() !== '';

/**
 * Save contact / RFQ inquiry to MongoDB (public form endpoint).
 * Accepts an optional drawing file (Base64) from the RFQ form.
 */
export const createInquiryHandler = async (
  req: express.Request,
  res: express.Response
) => {
  try {
    if (isHoneypotTripped(req.body || {})) {
      // Pretend success so bots learn nothing; store nothing.
      return res.status(201).json({ message: 'Inquiry submitted successfully! We will contact you soon.' });
    }

    const { name, email, subject, message, drawingName, drawingData, drawingMimeType } = req.body;

    const cleanName = sanitize(name, 100);
    const cleanEmail = sanitize(email, 254);
    const cleanSubject = sanitize(subject, 200);
    const cleanMessage = sanitize(message, 4000);

    if (!cleanEmail || !cleanMessage) {
      return res.status(400).json({ message: 'Email and message are required.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const inquiry: Record<string, unknown> = {
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
    };

    if (drawingData) {
      const mime = String(drawingMimeType || 'application/octet-stream').toLowerCase();
      if (!DRAWING_MIME_TYPES.has(mime)) {
        return res.status(400).json({ message: 'Drawing must be a PDF, CAD (DWG/DXF/STEP) or image file.' });
      }
      const size = base64ByteLength(String(drawingData));
      if (size < 0) {
        return res.status(400).json({ message: 'Drawing file could not be read. Please try again.' });
      }
      if (size > MAX_FILE_BYTES) {
        return res.status(413).json({ message: 'Drawing file is larger than 5 MB. Please attach a smaller file.' });
      }
      inquiry.drawingName = safeFileName(drawingName, 'drawing.pdf');
      inquiry.drawingMimeType = mime;
      inquiry.drawingData = String(drawingData);
    }

    const newInquiry = new InquiryModel(inquiry);
    await newInquiry.save();

    console.log(`📩 New inquiry saved: ${cleanEmail}`);

    // Email the company inbox so the RFQ is seen immediately, not only
    // when someone polls the admin API. Fail-open: never blocks the reply.
    void sendInquiryAlert({
      id: String(newInquiry._id),
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      drawingName: typeof inquiry.drawingName === 'string' ? inquiry.drawingName : undefined,
    });

    // Return only the id — never echo stored PII back to the client.
    res.status(201).json({
      message: 'Inquiry submitted successfully! We will contact you soon.',
      id: newInquiry._id,
    });
  } catch (error) {
    console.error('❌ Error saving inquiry:', error);
    res.status(500).json({ message: 'Error submitting inquiry. Please try again or email us directly.' });
  }
};

/**
 * Fetch all contact inquiries (admin-only; guarded in server.ts).
 * Drawing payloads are excluded from the list response.
 */
export const getInquiriesHandler = async (
  _req: express.Request,
  res: express.Response
) => {
  try {
    const inquiries = await InquiryModel.find().select('-drawingData').sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (error) {
    console.error('❌ Error fetching inquiries:', error);
    res.status(500).json({ message: 'Error fetching inquiries' });
  }
};

/**
 * Save career job application to MongoDB (public form endpoint).
 * Resume is optional; when present it must be PDF/DOC/DOCX ≤ 5 MB.
 */
export const createApplicationHandler = async (
  req: express.Request,
  res: express.Response
) => {
  try {
    if (isHoneypotTripped(req.body || {})) {
      return res.status(201).json({ message: 'Job application submitted successfully!' });
    }

    const { position, name, email, phone, qualification, languages, experience, resumeName, resumeData, resumeMimeType } = req.body;

    const cleanPosition = sanitize(position, 120);
    const cleanName = sanitize(name, 100);
    const cleanEmail = sanitize(email, 254);
    const cleanPhone = sanitize(phone, 30);
    const cleanQualification = sanitize(qualification, 200);
    const cleanLanguages = sanitize(languages, 200);
    const cleanExperience = sanitize(experience, 200);

    if (!cleanPosition || !cleanName || !cleanEmail || !cleanPhone || !cleanQualification) {
      return res.status(400).json({ message: 'Position, name, email, phone and qualification are required.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const application: Record<string, unknown> = {
      position: cleanPosition,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      qualification: cleanQualification,
      languages: cleanLanguages,
      experience: cleanExperience,
    };

    if (resumeData) {
      const mime = String(resumeMimeType || 'application/pdf').toLowerCase();
      if (!RESUME_MIME_TYPES.has(mime)) {
        return res.status(400).json({ message: 'Resume must be a PDF, DOC or DOCX file.' });
      }
      const size = base64ByteLength(String(resumeData));
      if (size < 0) {
        return res.status(400).json({ message: 'Resume file could not be read. Please try again.' });
      }
      if (size > MAX_FILE_BYTES) {
        return res.status(413).json({ message: 'Resume file is larger than 5 MB. Please attach a smaller file.' });
      }
      application.resumeName = safeFileName(resumeName, 'resume.pdf');
      application.resumeMimeType = mime;
      application.resumeData = String(resumeData);
    }

    const newApplication = new ApplicationModel(application);
    await newApplication.save();

    console.log(`💼 New job application saved: ${cleanName} for ${cleanPosition}`);

    void sendApplicationAlert({
      id: String(newApplication._id),
      position: cleanPosition,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      qualification: cleanQualification,
      languages: cleanLanguages,
      experience: cleanExperience,
      resumeName: typeof application.resumeName === 'string' ? application.resumeName : undefined,
    });

    res.status(201).json({
      message: 'Job application submitted successfully!',
      id: newApplication._id,
    });
  } catch (error) {
    console.error('❌ Error saving application:', error);
    res.status(500).json({ message: 'Error submitting job application. Please try again or email your resume.' });
  }
};

/**
 * Fetch all job applications (admin-only; guarded in server.ts).
 * Excludes resumeData for performance.
 */
export const getApplicationsHandler = async (
  _req: express.Request,
  res: express.Response
) => {
  try {
    const applications = await ApplicationModel.find()
      .select('-resumeData')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    console.error('❌ Error fetching applications:', error);
    res.status(500).json({ message: 'Error fetching applications' });
  }
};

/**
 * Download a specific application's resume file (admin-only).
 */
export const getApplicationResumeHandler = async (
  req: express.Request,
  res: express.Response
) => {
  try {
    const { id } = req.params;
    const application = await ApplicationModel.findById(id).select('resumeName resumeData resumeMimeType');

    if (!application || !application.resumeData) {
      return res.status(404).json({ message: 'Resume not found for this application.' });
    }

    const fileBuffer = Buffer.from(application.resumeData, 'base64');
    const mimeType = RESUME_MIME_TYPES.has(application.resumeMimeType || '')
      ? application.resumeMimeType
      : 'application/pdf';
    const fileName = safeFileName(application.resumeName, 'resume.pdf');

    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': fileBuffer.length.toString(),
      'X-Content-Type-Options': 'nosniff',
    });

    res.send(fileBuffer);
  } catch (error) {
    console.error('❌ Error downloading resume:', error);
    res.status(500).json({ message: 'Error downloading resume' });
  }
};
