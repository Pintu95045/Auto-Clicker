const { retry } = require('../utils/retry');
const { sleep } = require('../utils/sleep');

async function openForgotPasswordFlow(page, config, logger) {
  logger.debug('Navigating to target URL', { url: config.url });
  await page.goto(config.url, { waitUntil: 'domcontentloaded' });
  await page.click(config.selectors.forgotPassword);
  await page.waitForSelector(config.selectors.phoneInput);
}

async function sendInitialOtp(page, phone, config, logger) {
  await page.fill(config.selectors.phoneInput, phone);
  await page.click(config.selectors.sendOtp);
  logger.info('Initial OTP sent', { phone });
}

async function waitBetweenOtpActions(ms, signal, logger) {
  logger.debug('Waiting between OTP actions', { ms });
  await sleep(ms, signal);
}

async function resendOtp(page, config, logger, signal) {
  await retry(
    async (attempt) => {
      logger.debug('Attempting OTP resend', { attempt });
      await page.waitForSelector(config.selectors.resendOtp, {
        timeout: config.timings.resendSelectorTimeout,
        signal,
      });
      await page.click(config.selectors.resendOtp, { signal });
    },
    {
      attempts: config.retry.attempts,
      delayMs: config.retry.delay,
      backoff: config.retry.backoff,
      signal,
      onRetry: (error, attempt, waitMs) => {
        logger.warn('Resend attempt failed, retrying', {
          attempt,
          waitMs,
          error: error.message,
        });
      },
    },
  );
}

module.exports = {
  openForgotPasswordFlow,
  sendInitialOtp,
  waitBetweenOtpActions,
  resendOtp,
};
