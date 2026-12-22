const PROVIDERS = Object.freeze(['render', 'netlify', 'vercel']);

export function gatewayStatus(env = process.env) {
  const relayUrl = typeof env.ERIMAR_STYLE_GATEWAY_URL === 'string' ? env.ERIMAR_STYLE_GATEWAY_URL.trim() : '';
  const relayTokenConfigured = typeof env.ERIMAR_APP7_GATEWAY_TOKEN === 'string' && env.ERIMAR_APP7_GATEWAY_TOKEN.length >= 32;
  let validRelayUrl = false;
  try {
    const url = new URL(relayUrl);
    validRelayUrl = url.protocol === 'https:' && !url.username && !url.password;
  } catch {}

  const relayReady = validRelayUrl && relayTokenConfigured;
  return {
    gateway: 'ERIMAR MARK 7 Gateway',
    version: '0.1.0',
    mode: 'central-relay',
    status: relayReady ? 'relay-ready' : 'setup-required',
    relay: {
      configured: validRelayUrl,
      authenticationConfigured: relayTokenConfigured,
      ready: relayReady,
      target: validRelayUrl ? new URL(relayUrl).origin : null
    },
    providers: PROVIDERS.map(provider => ({
      id: provider,
      status: relayReady ? 'awaiting-provider-verification' : 'blocked-by-relay-setup',
      connected: false,
      writesEnabled: false
    })),
    safety: {
      secretsReturned: false,
      providerOperationsExecuted: false,
      productionChangesAllowed: false,
      humanApprovalRequired: true
    }
  };
}

export function isSupportedProvider(provider) {
  return PROVIDERS.includes(provider);
}
