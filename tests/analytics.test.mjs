import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import { validatePayload, originAllowed } from '../apps/admin/lib/analytics/validation.mjs';

const valid = { siteId: '0123456789abcdef', eventId: '01234567-89ab-4cde-8fab-0123456789ab', visitorId: '01234567-89ab-4cde-8fab-0123456789ab', sessionId: '01234567-89ab-4cde-8fab-0123456789ab', path: '/page?email=private#section', title: 'Page', referrer: 'https://search.example/query?secret=1', deviceType: 'desktop' };
test('normalizes paths and referrers without retaining query data', () => {
  const result = validatePayload(valid);
  assert.equal(result.path, '/page');
  assert.equal(result.referrerHost, 'search.example');
});
test('rejects invalid identifiers, paths and excessive fields', () => {
  for (const change of [{eventId:'bad'}, {path:'//evil'}, {path:'/\\evil'}, {title:'x'.repeat(201)}, {referrer:'javascript:alert(1)'}, {deviceType:'bot'}]) assert.equal(validatePayload({...valid, ...change}), null);
});
test('only accepts the configured exact host and an origin', () => {
  assert.equal(originAllowed('https://example.com', 'example.com'), true);
  assert.equal(originAllowed('https://other.example.com', 'example.com'), false);
  assert.equal(originAllowed('https://example.com/path', 'example.com'), false);
  assert.equal(originAllowed('null', 'example.com'), false);
});

test('tracker sends one asynchronous pageview without query or full referrer', () => {
  const sent = [];
  const storage = () => {
    const entries = new Map();
    return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
  };
  const context = {
    window: { crypto: webcrypto }, crypto: webcrypto, URL, Uint8Array,
    document: { currentScript: { dataset: { siteId: valid.siteId }, src: 'https://analytics.example/tracker.js' }, title: 'Page', referrer: 'https://search.example/secret?email=private' },
    location: { pathname: '/page' }, navigator: { userAgent: 'Example browser' },
    localStorage: storage(), sessionStorage: storage(),
    fetch: (url, options) => { sent.push({ url, options }); return Promise.resolve(); },
  };
  const tracker = readFileSync(new URL('../apps/admin/public/tracker.js', import.meta.url), 'utf8');
  runInNewContext(tracker, context);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://analytics.example/api/analytics/track');
  const payload = JSON.parse(sent[0].options.body);
  assert.equal(payload.path, '/page');
  assert.equal(payload.referrer, 'https://search.example');
  assert.ok(validatePayload(payload));
  context.navigator.doNotTrack = '1';
  runInNewContext(tracker, context);
  assert.equal(sent.length, 1);
});

test('portfolio tracker sends events through the first-party proxy', () => {
  const sent = [];
  const context = {
    window: { crypto: webcrypto }, crypto: webcrypto, URL, Uint8Array,
    document: { currentScript: { dataset: { siteId: valid.siteId }, src: 'https://profile.example/tracker.js' }, title: 'Page', referrer: '' },
    location: { pathname: '/page' }, navigator: { userAgent: 'Example browser' },
    localStorage: { getItem: () => null, setItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    fetch: (url, options) => { sent.push({ url, options }); return Promise.resolve(); },
  };
  const tracker = readFileSync(new URL('../public/tracker.js', import.meta.url), 'utf8');
  runInNewContext(tracker, context);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, '/api/track');
  assert.equal(sent[0].options.method, 'POST');
  assert.equal(sent[0].options.headers['Content-Type'], 'text/plain');
  assert.ok(validatePayload(JSON.parse(sent[0].options.body)));
});
