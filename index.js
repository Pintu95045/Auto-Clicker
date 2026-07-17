const loadConfig = require('./config/config');
const { runApp } = require('./core/app');

const config = loadConfig();

runApp({
  url: config.url,
  phones: config.phones,
  headless: config.browser.headless,
  steps: config.steps,
  selectorTimeout: config.timings.selectorTimeout,
  navigationTimeout: config.timings.navigationTimeout,
  logging: config.logging,
  browser: config.browser,
})
  .then((exitCode) => {
    process.exit(exitCode);
  })
  .catch((error) => {
    console.error('[FATAL]', error);
    process.exit(2);
  });
