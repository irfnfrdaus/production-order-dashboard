const DEV_DEFAULTS = {
  JWT_SECRET: 'dev-only-secret-change-me-before-deploying',
  AUTH_PASSWORD: 'factory-demo',
};

/** Development gets a default; production must be configured explicitly. */
function secret(env, name) {
  if (env[name]) return env[name];
  if (env.NODE_ENV === 'production') {
    throw new Error(`${name} must be set when NODE_ENV=production`);
  }
  return DEV_DEFAULTS[name];
}

export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3000),
    databasePath: env.DATABASE_PATH ?? './data/orders.db',
    timeZone: env.FACTORY_TIMEZONE || undefined,
    trustProxyHops: Number(env.TRUST_PROXY_HOPS ?? 0),
    auth: {
      username: env.AUTH_USERNAME ?? 'manager',
      password: secret(env, 'AUTH_PASSWORD'),
      jwtSecret: secret(env, 'JWT_SECRET'),
      jwtExpiresIn: env.JWT_EXPIRES_IN ?? '8h',
    },
  };
}
