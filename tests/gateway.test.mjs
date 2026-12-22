import test from 'node:test';
import assert from 'node:assert/strict';
import { gatewayStatus, isSupportedProvider } from '../src/gateway.mjs';

test('gateway stays in setup-required state without relay configuration', () => {
  const status = gatewayStatus({});
  assert.equal(status.status, 'setup-required');
  assert.equal(status.relay.ready, false);
  assert.ok(status.providers.every(provider => provider.connected === false));
  assert.equal(status.safety.secretsReturned, false);
});

test('gateway reports relay-ready only with HTTPS URL and a sufficiently long token', () => {
  const status = gatewayStatus({
    ERIMAR_STYLE_GATEWAY_URL: 'https://style.example.test/api/gateway',
    ERIMAR_APP7_GATEWAY_TOKEN: 'x'.repeat(40)
  });
  assert.equal(status.status, 'relay-ready');
  assert.equal(status.relay.ready, true);
  assert.equal(status.providers[0].status, 'awaiting-provider-verification');
});

test('gateway rejects insecure or credential-bearing relay URLs', () => {
  assert.equal(gatewayStatus({
    ERIMAR_STYLE_GATEWAY_URL: 'http://style.example.test',
    ERIMAR_APP7_GATEWAY_TOKEN: 'x'.repeat(40)
  }).status, 'setup-required');
  assert.equal(gatewayStatus({
    ERIMAR_STYLE_GATEWAY_URL: 'https://user:pass@style.example.test',
    ERIMAR_APP7_GATEWAY_TOKEN: 'x'.repeat(40)
  }).status, 'setup-required');
});

test('provider allowlist is explicit', () => {
  assert.equal(isSupportedProvider('render'), true);
  assert.equal(isSupportedProvider('netlify'), true);
  assert.equal(isSupportedProvider('vercel'), true);
  assert.equal(isSupportedProvider('shell'), false);
});
