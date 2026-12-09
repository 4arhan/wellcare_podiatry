'use strict';

/**
 * Handles the website's enquiry forms (appointment request, contact form).
 *
 * The pages still use the original form markup and script, which expect the
 * reply format WordPress used to give. This function receives the submission,
 * emails it to the clinic, and answers in that same format.
 *
 * Settings (Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY        required to send email (https://resend.com)
 *   FORM_TO_EMAIL         where enquiries go   (default support@wellcarepodiatry.com.au)
 *   FORM_FROM_EMAIL       sender shown on the email; must be on a domain verified in Resend
 *   FORM_WEBHOOK_URL      optional: also POST each enquiry as JSON to this URL
 *   FORM_SUCCESS_MESSAGE  optional: text shown to the visitor after sending
 */

const FORMS = require('./_forms.json');

const TO_DEFAULT = 'support@wellcarepodiatry.com.au';
const FROM_DEFAULT = 'Wellcare Podiatry Website <website@wellcarepodiatry.com.au>';
const SUCCESS_DEFAULT = 'Thank you for contacting us, we will be in touch shortly.';
const FALLBACK = 'Please call +61 452 284 141 or email support@wellcarepodiatry.com.au.';
const MAX_BODY = 64 * 1024;
const MAX_FIELD = 5000;

const recent = new Map(); // best-effort flood guard, per running instance

function reply(res, ok, message, extra) {
  const data = Object.assign({ message: '<p>' + escapeHtml(message) + '</p>', success: ok }, extra);
  if (!ok && !data.errors) data.errors = [];
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ success: ok, data }));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function readStream(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c); // keep reading so we can still answer, but store nothing more
    });
    req.on('end', () => (size > MAX_BODY ? reject(new Error('too large')) : resolve(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

function parseMultipart(text, contentType) {
  const out = {};
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!m) return out;
  for (const part of text.split('--' + (m[1] || m[2]))) {
    const split = part.indexOf('\r\n\r\n');
    if (split < 0) continue;
    const head = part.slice(0, split);
    if (/filename=/i.test(head)) continue; // no uploads on these forms
    const name = /name="([^"]*)"/i.exec(head);
    if (name) out[name[1]] = part.slice(split + 4).replace(/\r\n$/, '');
  }
  return out;
}

async function readFields(req) {
  const type = String(req.headers['content-type'] || '').toLowerCase();
  let body;
  try {
    body = req.body; // filled in by Vercel for JSON and URL-encoded posts
  } catch (e) {
    body = undefined;
  }
  if (body && typeof body === 'object' && !Buffer.isBuffer(body)) return body;
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : typeof body === 'string' ? body : await readStream(req);
  if (text.length > MAX_BODY) throw new Error('too large');
  if (type.includes('application/json')) return JSON.parse(text || '{}');
  if (type.includes('multipart/form-data')) return parseMultipart(text, req.headers['content-type']);
  return Object.fromEntries(new URLSearchParams(text));
}

function clean(value) {
  if (Array.isArray(value)) value = value.join(', ');
  return String(value == null ? '' : value).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
}

function oneLine(value) {
  return clean(value).replace(/\s+/g, ' ');
}

function prettyName(name) {
  const t = /^time-\d+-(hours|minutes|ampm)$/.exec(name);
  if (t) return 'Preferred time (' + t[1] + ')';
  return name.replace(/-\d+$/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

function sameSite(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === String(req.headers['x-forwarded-host'] || req.headers.host || '');
  } catch (e) {
    return false;
  }
}

function tooMany(ip) {
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < 60000);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > 5;
}

async function sendEmail(env, message) {
  const payload = {
    from: env.FORM_FROM_EMAIL || FROM_DEFAULT,
    to: (env.FORM_TO_EMAIL || TO_DEFAULT).split(',').map((s) => s.trim()).filter(Boolean),
    subject: message.subject,
    text: message.text,
    html: message.html,
  };
  if (message.replyTo) payload.reply_to = message.replyTo;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error('email service answered ' + r.status + ': ' + (await r.text()).slice(0, 300));
}

async function sendWebhook(env, message) {
  const r = await fetch(env.FORM_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ form: message.title, formId: message.formId, page: message.page, submittedAt: message.at, fields: message.fields }),
  });
  if (!r.ok) throw new Error('webhook answered ' + r.status);
}

module.exports = async function handler(req, res) {
  const env = process.env;
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, data: { message: 'Method not allowed', success: false, errors: [] } }));
    return;
  }
  if (!sameSite(req)) return reply(res, false, 'This form can only be sent from our website. ' + FALLBACK);

  let fields;
  try {
    fields = await readFields(req);
  } catch (e) {
    return reply(res, false, 'We could not read your message. ' + FALLBACK);
  }

  const formId = oneLine(fields.form_id);
  const form = FORMS[formId];
  if (!form) return reply(res, false, 'We could not send this form. ' + FALLBACK);

  const success = { form_id: formId, behav: 'behaviour-thankyou' };
  const successMessage = env.FORM_SUCCESS_MESSAGE || SUCCESS_DEFAULT;

  // A hidden field real visitors never see or fill in. Automated senders do; answer politely and drop it.
  if (clean(fields.company_website) !== '') return reply(res, true, successMessage, success);
  // Added by the page's own script; a post without it did not come from the form on the site.
  if (fields._t === undefined) return reply(res, false, 'We could not send this form. ' + FALLBACK);

  const ip = oneLine(String(req.headers['x-forwarded-for'] || '').split(',')[0]) || 'unknown';
  if (tooMany(ip)) return reply(res, false, 'Too many messages in a short time. Please wait a minute and try again.');

  const rows = [];
  const errors = [];
  const values = {};
  for (const name of form.order) {
    const def = form.fields[name];
    let value = /^textarea/.test(name) ? clean(fields[name]) : oneLine(fields[name]);
    if (value.length > MAX_FIELD) value = value.slice(0, MAX_FIELD);
    const label = def.label && def.label !== name ? def.label : prettyName(name);
    if (!value) {
      if (def.required) errors.push({ [name]: 'This field is required. Please enter ' + label.replace(/^Your /, 'your ') + '.' });
      continue;
    }
    if (def.type === 'email' && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) {
      errors.push({ [name]: 'This is not a valid email.' });
      continue;
    }
    if (def.options && Object.prototype.hasOwnProperty.call(def.options, value)) value = def.options[value];
    values[name] = value;
    rows.push([label, value]);
  }
  if (errors.length) return reply(res, false, 'Please correct the errors before submission.', { errors });
  if (!rows.length) return reply(res, false, 'Please fill in the form before sending.');

  const page = oneLine(fields.current_url || fields._wp_http_referer || req.headers.referer || '').slice(0, 300);
  const at = new Date().toISOString();
  const name = values['name-1'] || '';
  const message = {
    formId,
    title: form.title,
    page,
    at,
    fields: Object.fromEntries(rows),
    replyTo: values['email-1'] || undefined,
    subject: (form.title + (name ? ' from ' + name : '')).slice(0, 150),
    text: rows.map(([k, v]) => k + ': ' + v).join('\n') + '\n\n--\nSent from the website form' + (page ? ' on ' + page : '') + '\n' + at,
    html:
      '<h2 style="font:600 18px sans-serif">' + escapeHtml(form.title) + '</h2><table cellpadding="6" style="font:14px sans-serif;border-collapse:collapse">' +
      rows.map(([k, v]) => '<tr><td style="color:#555;vertical-align:top;border-bottom:1px solid #eee">' + escapeHtml(k) + '</td><td style="border-bottom:1px solid #eee">' + escapeHtml(v).replace(/\n/g, '<br>') + '</td></tr>').join('') +
      '</table><p style="font:12px sans-serif;color:#777">Sent from the website form' + (page ? ' on ' + escapeHtml(page) : '') + ' · ' + at + '</p>',
  };

  if (!env.RESEND_API_KEY && !env.FORM_WEBHOOK_URL) {
    console.error('Enquiry form: no delivery configured (set RESEND_API_KEY or FORM_WEBHOOK_URL). Submission was not delivered.');
    return reply(res, false, 'Sorry, our online form is not available right now. ' + FALLBACK);
  }

  const jobs = [];
  if (env.RESEND_API_KEY) jobs.push(sendEmail(env, message));
  if (env.FORM_WEBHOOK_URL) jobs.push(sendWebhook(env, message));
  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.error('Enquiry form delivery failed:', r.reason && r.reason.message));
  if (failed.length === results.length) return reply(res, false, 'Sorry, we could not send your message. ' + FALLBACK);

  return reply(res, true, successMessage, success);
};
