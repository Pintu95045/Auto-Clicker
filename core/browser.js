const { chromium } = require('playwright');
const { resolveFromRoot } = require('../utils/paths');

async function launchBrowser(config, logger) {
  const userDataDir = config.browser.userDataDir ?? resolveFromRoot('user-data');
  const launchOptions = {
    headless: config.browser.headless,
    slowMo: config.browser.slowMo,
  };

  logger.info('Launching browser', {
    headless: config.browser.headless,
    userDataDir,
  });

  const context = await chromium.launchPersistentContext(
    userDataDir,
    launchOptions,
  );

  context.setDefaultTimeout(config.timings.selectorTimeout);
  context.setDefaultNavigationTimeout(config.timings.navigationTimeout);

  const page = context.pages()[0] ?? (await context.newPage());

  logger.info('Browser ready');

  return {
    context,
    page,
    async close(reason = 'shutdown') {
      logger.info('Closing browser', { reason });
      await context.close();
    },
  };
}

module.exports = {
  launchBrowser,
};
