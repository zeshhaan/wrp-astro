// @ts-expect-error Bun supplies this module at test runtime.
import { expect, mock, test } from 'bun:test';
import { reviewCopy } from './enquiry-review';

const original = { subject: 'Quote request', html: '<body><p>Original</p></body>', text: 'Original' };
const decision = (pitch: number, customer: number) => ({
  answers: { pitch: { type: 'noul', noul: pitch }, customer: { type: 'noul', noul: customer } },
});

test('flags only the private copy and sends a bounded, redacted note to Clef', async () => {
  let input = '';
  const copy = await reviewCopy({ run: async (model, data) => {
    input = JSON.stringify({ model, data });
    return decision(0.975, 0.03);
  } }, original, 'Rana offers CRM automation. rana@example.test +971 55555 https://example.test/x', 'Rana');
  expect(input).toContain('@cf/cloudflare/clef-2');
  expect(input).toContain('CRM automation');
  expect(input).not.toMatch(/rana|example\.test|971|55555|Quote request|Original/i);
  expect(copy.subject).toBe('[Possible spam] [WRP] Quote request');
  expect(copy.html).toContain('97.5');
  expect(copy.html).toContain('<p>Original</p>');
  expect(copy.text).toContain('Monitoring only');
  expect(original.subject).toBe('Quote request');
});

test('keeps uncertain, mixed and customer messages intact, even on model failure', async () => {
  for (const response of [decision(0.89, 0.01), decision(0.99, 0.11), decision(0.99, 0.8),
    decision(0.03, 0.99), decision(1, -1), decision(NaN, 0), { answers: {} }, null]) {
    expect(await reviewCopy({ run: async () => response }, original, 'Customer request', null)).toBe(original);
  }
  let calls = 0;
  const unavailable = { run: async () => { calls++; throw new Error('quota'); } };
  for (const note of [null, '', '123 test@example.test']) {
    expect(await reviewCopy(unavailable, original, note, null)).toBe(original);
  }
  expect(calls).toBe(0);
  expect(await reviewCopy(unavailable, original, 'كم السعر؟', null)).toBe(original);
  expect(calls).toBe(1);
  expect(await reviewCopy(undefined, original, 'Test', null)).toBe(original);
  const stalled = { run: () => new Promise<never>(() => {}) };
  expect(await reviewCopy(stalled, original, 'Test', null, 5)).toBe(original);
});

test('only the operator envelope includes the review banner, with the original outcome links', async () => {
  const calls: { to: string; raw: string }[] = [];
  mock.module('cloudflare:email', () => ({
    EmailMessage: class {
      constructor(public from: string, public to: string, public raw: string) {}
    },
  }));
  const { sendLeadEmail, OPERATOR } = await import('./lead-notification-email');
  const { CONTACT_STUDIO_EMAIL } = await import('./contact-notification-recovery');
  let reviews = 0;
  const env = {
    AI: { run: async () => { reviews++; return decision(0.98, 0.01); } },
    EMAIL: { send: async (envelope: typeof calls[number]) => calls.push(envelope) },
  } as unknown as Cloudflare.Env;
  const lead = { sender: 'WRP Quote Form', subject: 'Test lead', html: '<body>Outcome link</body>',
    note: 'An agency demo', name: null };
  await sendLeadEmail(env, CONTACT_STUDIO_EMAIL, lead);
  expect(reviews).toBe(0);
  await sendLeadEmail(env, OPERATOR, lead);
  expect(reviews).toBe(1);
  expect(calls.map(c => c.to)).toEqual([CONTACT_STUDIO_EMAIL, OPERATOR]);
  expect(calls[0].raw).not.toContain(OPERATOR);
  expect(calls[0].raw).not.toContain('Clef');
  expect(calls[1].raw).toContain('Clef');
  for (const envelope of calls) expect(envelope.raw).toContain('Outcome link');
});
