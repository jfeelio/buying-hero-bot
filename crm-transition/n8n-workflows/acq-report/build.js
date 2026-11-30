// Builds 11-acq-report-mailer.cloud.json -- the n8n half of the weekly
// acquisitions report. GitHub Actions (weekly-acq-report/) builds the PDF and
// POSTs it here; this workflow only emails it.
//
// Security: the webhook requires the X-Report-Key header (httpHeaderAuth
// credential acqrpthdr0001, value = GitHub secret ACQ_REPORT_WEBHOOK_KEY), and
// the recipients are fixed below, so the endpoint can't be used as a relay.
// The weekly report goes To Jorge with the team on CC (Jorge 2026-11-29); failure alerts ("failure"
// kind, used by the fixer agent and the probate mailer) stay with Jorge only. One email per report
// subject (= per week): a repeat within 3 days is dropped unless the payload sets force:true
// (workflow static data, written by "Mark sent" after Gmail succeeds).
const fs = require('fs');

// Team addresses live in recipients.json next to this file, which is gitignored (the repo is
// public), like the MLS sweep's list. {"report": [...], "report_cc": [...], "alerts": [...]}; Jorge-only fallback.
const R = fs.existsSync(__dirname + '/recipients.json')
  ? JSON.parse(fs.readFileSync(__dirname + '/recipients.json', 'utf8'))
  : { report: ['jorge@buyinghero.com'], alerts: ['jorge@buyinghero.com'] };
const REPORT_TO = R.report.join(',');
const ALERTS_TO = R.alerts.join(',');
const REPORT_CC = (R.report_cc || []).join(',');
const GMAIL = { gmailOAuth2: { id: 'gmailbh000001', name: 'Gmail - Buying Hero' } };
const HEADER = { httpHeaderAuth: { id: 'acqrpthdr0001', name: 'Acq Report Webhook Key' } };
const id = (n) => `e0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const nodes = [
  { parameters: { httpMethod: 'POST', path: 'acq-report', authentication: 'headerAuth',
                  responseMode: 'lastNode', options: {} },
    id: id(1), name: 'Report webhook', type: 'n8n-nodes-base.webhook', typeVersion: 2,
    position: [0, 0], webhookId: id(1), credentials: HEADER },

  { parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `
const b = $input.first().json.body || {};
if (!['report', 'failure'].includes(b.kind)) throw new Error('unknown kind: ' + b.kind);
if (b.kind === 'report' && !b.pdf_base64) throw new Error('report without pdf_base64');
// One email per report subject (= per week): a second send within 3 days is dropped unless the caller sets force.
if (b.kind === 'report' && !b.force) {
  const sent = ($getWorkflowStaticData('global').sent) || {};
  const prev = sent[String(b.subject || '')];
  if (prev && Date.now() - prev < 3 * 864e5) return [];
}
return [{ json: {
  kind: b.kind,
  subject: String(b.subject || 'Acquisitions report').slice(0, 200),
  html: String(b.html || ''),
  filename: String(b.filename || 'Acquisitions Report.pdf').replace(/[^\w .()-]/g, ''),
  pdf_base64: b.pdf_base64 || '',
} }];` },
    id: id(2), name: 'Validate', type: 'n8n-nodes-base.code', typeVersion: 2, position: [220, 0] },

  { parameters: { conditions: { options: { caseSensitive: true, typeValidation: 'strict' },
      conditions: [{ leftValue: '={{ $json.kind }}', rightValue: 'report',
                     operator: { type: 'string', operation: 'equals' } }], combinator: 'and' }, options: {} },
    id: id(3), name: 'Has PDF?', type: 'n8n-nodes-base.if', typeVersion: 2, position: [440, 0] },

  { parameters: { operation: 'toBinary', sourceProperty: 'pdf_base64', binaryPropertyName: 'data',
                  options: { fileName: '={{ $json.filename }}', mimeType: 'application/pdf' } },
    id: id(4), name: 'PDF to file', type: 'n8n-nodes-base.convertToFile', typeVersion: 1.1, position: [660, -100] },

  { parameters: { resource: 'message', operation: 'send', sendTo: REPORT_TO,
                  subject: "={{ $('Validate').item.json.subject }}", emailType: 'html',
                  message: "={{ $('Validate').item.json.html }}",
                  options: { attachmentsUi: { attachmentsBinary: [{ property: 'data' }] }, appendAttribution: false,
                             ...(REPORT_CC ? { ccList: REPORT_CC } : {}) } },
    id: id(5), name: 'Email report', type: 'n8n-nodes-base.gmail', typeVersion: 2.1, position: [880, -100], credentials: GMAIL },

  { parameters: { resource: 'message', operation: 'send', sendTo: ALERTS_TO,
                  subject: '={{ $json.subject }}', emailType: 'html', message: '={{ $json.html }}',
                  options: { appendAttribution: false } },
    id: id(6), name: 'Email failure', type: 'n8n-nodes-base.gmail', typeVersion: 2.1, position: [660, 100], credentials: GMAIL },

  { parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `
const sd = $getWorkflowStaticData('global');
sd.sent = sd.sent || {};
const now = Date.now();
for (const k of Object.keys(sd.sent)) if (now - sd.sent[k] > 14 * 864e5) delete sd.sent[k];
sd.sent[$('Validate').first().json.subject] = now;
return [{ json: { ok: true, sent: $('Validate').first().json.subject } }];` },
    id: id(9), name: 'Mark sent', type: 'n8n-nodes-base.code', typeVersion: 2, position: [1100, -100] },
];

const link = (...to) => ({ main: to.map((t) => (t ? [{ node: t, type: 'main', index: 0 }] : [])) });
const connections = {
  'Report webhook': link('Validate'),
  'Validate': link('Has PDF?'),
  'Has PDF?': link('PDF to file', 'Email failure'),
  'PDF to file': link('Email report'),
  'Email report': link('Mark sent'),
};

fs.writeFileSync(__dirname + '/../11-acq-report-mailer.cloud.json', JSON.stringify({
  id: 'acqreport0001', name: '11 - Weekly Acquisitions Report Mailer', nodes, connections,
  settings: { timezone: 'America/New_York', executionOrder: 'v1' }, active: false,
}, null, 2));
new Function(nodes[1].parameters.jsCode.replace(/\$input/g, 'x'));  // syntax check
console.log('wrote 11-acq-report-mailer.cloud.json |', nodes.length, 'nodes');
