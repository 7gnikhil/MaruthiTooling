import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

/**
 * Email alerts for website form submissions (inquiries / job applications).
 *
 * Why this exists: form submissions are saved to MongoDB only. Without an
 * alert, a new RFQ sits unseen until someone polls the token-locked admin
 * API. These alerts email the company inbox the moment a submission lands,
 * with Reply-To set to the customer so a reply goes straight back to them.
 *
 * Configuration (all via environment, never committed):
 *   SMTP_HOST       e.g. smtp.gmail.com (default)
 *   SMTP_PORT       465 (default, implicit TLS) or 587 (STARTTLS)
 *   SMTP_USER       sending mailbox login
 *   SMTP_PASS       mailbox password / app password
 *   SMTP_FROM       From header (default: SMTP_USER)
 *   ALERT_EMAIL_TO  inbox that receives alerts
 *                   (default: infomaruthitooling@gmail.com)
 *
 * Fail-open by design: if SMTP is not configured or sending fails, the
 * submission is still saved and the visitor still sees success — the
 * failure is only logged. Set MAIL_JSON_TRANSPORT=1 to use Nodemailer's
 * JSON transport instead of SMTP (local verification without a mailbox).
 */

const ALERT_TO = process.env.ALERT_EMAIL_TO || 'infomaruthitooling@gmail.com';

let transporter: Transporter | null | undefined;

const getTransporter = (): Transporter | null => {
  if (transporter !== undefined) return transporter;

  if (process.env.MAIL_JSON_TRANSPORT === '1') {
    transporter = nodemailer.createTransport({ jsonTransport: true });
    return transporter;
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    console.warn('⚠️ Email alerts disabled: SMTP_USER/SMTP_PASS not set. Submissions are saved to the database only.');
    transporter = null;
    return transporter;
  }

  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
};

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const row = (label: string, value: string): string =>
  value ? `<p style="margin:4px 0"><strong>${label}:</strong> ${escapeHtml(value)}</p>` : '';

const sendAlert = async (subject: string, replyTo: string, htmlBody: string, textBody: string): Promise<void> => {
  const transport = getTransporter();
  if (!transport) return;
  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || 'Maruthi Toolings Website <no-reply@maruthitoolings.in>',
      to: ALERT_TO,
      replyTo,
      subject,
      text: textBody,
      html: htmlBody,
    });
    console.log(`✉️ Alert email sent: ${subject}`);
  } catch (error) {
    // Fail-open: the submission is already saved; never break the form.
    console.error('❌ Alert email failed (submission is saved in the database):', error);
  }
};

export interface InquiryAlert {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  drawingName?: string;
}

export const sendInquiryAlert = async (inquiry: InquiryAlert): Promise<void> => {
  const subject = `New website inquiry${inquiry.subject ? `: ${inquiry.subject}` : ''} — ${inquiry.name || inquiry.email}`;
  const drawingNote = inquiry.drawingName
    ? `A drawing file (${inquiry.drawingName}) is attached to this inquiry in the website records (record ID ${inquiry.id}).`
    : '';
  const textBody = [
    'A new inquiry was submitted on maruthitoolings.in.',
    '',
    `Name: ${inquiry.name || '(not given)'}`,
    `Email: ${inquiry.email}`,
    inquiry.subject ? `Subject: ${inquiry.subject}` : '',
    '',
    'Message:',
    inquiry.message,
    drawingNote ? `\n${drawingNote}` : '',
    '',
    'Reply to this email to answer the customer directly.',
  ].filter(Boolean).join('\n');
  const htmlBody = `
    <h2 style="font-family:Arial,sans-serif;color:#0D295E">New website inquiry</h2>
    <div style="font-family:Arial,sans-serif;font-size:14px;color:#222">
      ${row('Name', inquiry.name)}
      ${row('Email', inquiry.email)}
      ${row('Subject', inquiry.subject)}
      <p style="margin:12px 0 4px"><strong>Message:</strong></p>
      <p style="margin:0;white-space:pre-wrap">${escapeHtml(inquiry.message)}</p>
      ${drawingNote ? `<p style="margin:12px 0 0;color:#555">${escapeHtml(drawingNote)}</p>` : ''}
      <p style="margin:16px 0 0;color:#555">Reply to this email to answer the customer directly.</p>
    </div>`;
  await sendAlert(subject, inquiry.email, htmlBody, textBody);
};

export interface ApplicationAlert {
  id: string;
  position: string;
  name: string;
  email: string;
  phone: string;
  qualification: string;
  languages: string;
  experience: string;
  resumeName?: string;
}

export const sendApplicationAlert = async (application: ApplicationAlert): Promise<void> => {
  const subject = `New job application: ${application.position} — ${application.name}`;
  const resumeNote = application.resumeName
    ? `Resume (${application.resumeName}) is attached to this application in the website records (record ID ${application.id}).`
    : 'No resume file was attached.';
  const textBody = [
    'A new job application was submitted on maruthitoolings.in.',
    '',
    `Position: ${application.position}`,
    `Name: ${application.name}`,
    `Email: ${application.email}`,
    `Phone: ${application.phone}`,
    `Qualification: ${application.qualification}`,
    application.languages ? `Languages: ${application.languages}` : '',
    application.experience ? `Experience: ${application.experience}` : '',
    '',
    resumeNote,
    '',
    'Reply to this email to answer the candidate directly.',
  ].filter(Boolean).join('\n');
  const htmlBody = `
    <h2 style="font-family:Arial,sans-serif;color:#0D295E">New job application</h2>
    <div style="font-family:Arial,sans-serif;font-size:14px;color:#222">
      ${row('Position', application.position)}
      ${row('Name', application.name)}
      ${row('Email', application.email)}
      ${row('Phone', application.phone)}
      ${row('Qualification', application.qualification)}
      ${row('Languages', application.languages)}
      ${row('Experience', application.experience)}
      <p style="margin:12px 0 0;color:#555">${escapeHtml(resumeNote)}</p>
      <p style="margin:16px 0 0;color:#555">Reply to this email to answer the candidate directly.</p>
    </div>`;
  await sendAlert(subject, application.email, htmlBody, textBody);
};
