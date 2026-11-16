export const reviewSchema = {
  type: 'object', additionalProperties: false,
  required: ['coverage', 'summary', 'findings', 'limitations', 'sources', 'unreviewedFiles'],
  properties: {
    coverage: { enum: ['complete', 'incomplete'] }, summary: { type: 'string', minLength: 1 },
    findings: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['severity', 'file', 'line', 'message', 'evidence'], properties: { severity: { enum: ['critical', 'high', 'medium', 'low'] }, file: { type: 'string' }, line: { type: 'integer', minimum: 1 }, message: { type: 'string' }, evidence: { type: 'string' } } } },
    limitations: { type: 'array', items: { type: 'string' } }, sources: { type: 'array', items: { type: 'string' } }, unreviewedFiles: { type: 'array', items: { type: 'string' } },
  },
};

export function parseReview(envelope) {
  const review = envelope.structured_output;
  if (!review || !['complete', 'incomplete'].includes(review.coverage) || typeof review.summary !== 'string' || !review.summary.trim() || !Array.isArray(review.findings) || ['limitations', 'sources', 'unreviewedFiles'].some(key => !Array.isArray(review[key]) || review[key].some(value => typeof value !== 'string')) || review.findings.some(f => !f || !['critical', 'high', 'medium', 'low'].includes(f.severity) || !Number.isInteger(f.line) || f.line < 1 || ['file', 'message', 'evidence'].some(key => typeof f[key] !== 'string' || !f[key].trim()))) throw new Error('Invalid structured review; raw result retained');
  return review;
}

export function renderReview(review) {
  return [review.summary, ...review.findings.map(f => `- ${f.severity}: ${f.file}:${f.line} — ${f.message}\n  Evidence: ${f.evidence}`), ...['limitations', 'sources', 'unreviewedFiles'].map(key => `${key}:\n${review[key].map(value => `- ${value}`).join('\n') || 'none'}`)].join('\n\n');
}
