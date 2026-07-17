const { resolveFromRoot } = require('../utils/paths');
const defaultWorkflow = require('./defaultWorkflow');
const {
  parseBoolean,
  parseList,
  parseNumber,
  validateConfig,
} = require('./schema');

const defaults = {
  url: defaultWorkflow.url,
  phones: defaultWorkflow.phones,
  headless: defaultWorkflow.headless,
  steps: defaultWorkflow.steps,
  timings: {
    navigationTimeout: 30_000,
    selectorTimeout: 15_000,
  },
  retry: {
    attempts: 3,
    delay: 2000,
    backoff: 1.5,
  },
  browser: {
    headless: false,
    userDataDir: resolveFromRoot('user-data'),
    slowMo: 0,
  },
  logging: {
    level: 'info',
    json: false,
  },
};

function loadConfig(overrides = {}) {
  const config = {
    url: process.env.AC_URL ?? defaults.url,
    phones: parseList(process.env.AC_PHONES, defaults.phones),
    headless: parseBoolean(process.env.AC_HEADLESS, defaults.headless),
    steps: overrides.steps ?? defaultWorkflow.steps,
    timings: {
      ...defaults.timings,
      navigationTimeout: parseNumber(
        process.env.AC_NAV_TIMEOUT_MS,
        defaults.timings.navigationTimeout,
      ),
      selectorTimeout: parseNumber(
        process.env.AC_SELECTOR_TIMEOUT_MS,
        defaults.timings.selectorTimeout,
      ),
    },
    retry: {
      ...defaults.retry,
      attempts: parseNumber(process.env.AC_RETRY_ATTEMPTS, defaults.retry.attempts),
      delay: parseNumber(process.env.AC_RETRY_DELAY_MS, defaults.retry.delay),
    },
    browser: {
      ...defaults.browser,
      headless: parseBoolean(process.env.AC_HEADLESS, defaults.browser.headless),
      userDataDir: process.env.AC_USER_DATA_DIR ?? defaults.browser.userDataDir,
      slowMo: parseNumber(process.env.AC_SLOW_MO_MS, defaults.browser.slowMo),
    },
    logging: {
      ...defaults.logging,
      level: process.env.AC_LOG_LEVEL ?? defaults.logging.level,
      json: parseBoolean(process.env.AC_LOG_JSON, defaults.logging.json),
    },
    ...overrides,
  };

  return validateConfig(config);
}

module.exports = loadConfig;
module.exports.loadConfig = loadConfig;
module.exports.defaults = defaults;
