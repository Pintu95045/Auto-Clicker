const {
  openForgotPasswordFlow,
  resendOtp,
  sendInitialOtp,
  waitBetweenOtpActions,
} = require('../actions/otpFlow');

function createEmptyStats() {
  return {
    totalPhones: 0,
    completedPhones: 0,
    failedPhones: 0,
    resendSuccesses: 0,
    resendFailures: 0,
    failures: [],
  };
}

async function processPhone(page, phone, config, logger, signal) {
  const phoneLogger = logger.child({ phone });

  await openForgotPasswordFlow(page, config, phoneLogger);
  await sendInitialOtp(page, phone, config, phoneLogger);
  await waitBetweenOtpActions(config.timings.waitAfterSendOtp, signal, phoneLogger);

  let resendSuccesses = 0;
  let resendFailures = 0;

  for (let attempt = 1; attempt <= config.maxRetriesPerNumber; attempt++) {
    if (signal.aborted) {
      throw signal.reason ?? new Error('Task aborted');
    }

    try {
      await resendOtp(page, config, phoneLogger, signal);
      resendSuccesses += 1;
      phoneLogger.info('OTP resent', {
        attempt,
        maxAttempts: config.maxRetriesPerNumber,
      });

      if (attempt < config.maxRetriesPerNumber) {
        await waitBetweenOtpActions(
          config.timings.waitAfterSendOtp,
          signal,
          phoneLogger,
        );
      }
    } catch (error) {
      resendFailures += 1;
      phoneLogger.error('Resend failed', {
        attempt,
        error: error.message,
      });

      if (isClosedError(error)) {
        throw error;
      }
    }
  }

  return { resendSuccesses, resendFailures };
}

async function runTask(page, config, logger, signal) {
  const stats = createEmptyStats();
  stats.totalPhones = config.phones.length;

  logger.info('Starting task run', {
    phones: config.phones.length,
    maxRetriesPerNumber: config.maxRetriesPerNumber,
  });

  for (const phone of config.phones) {
    if (signal.aborted) {
      break;
    }

    try {
      const result = await processPhone(page, phone, config, logger, signal);
      stats.completedPhones += 1;
      stats.resendSuccesses += result.resendSuccesses;
      stats.resendFailures += result.resendFailures;
    } catch (error) {
      stats.failedPhones += 1;
      stats.failures.push({ phone, error: error.message });
      logger.error('Phone processing failed', {
        phone,
        error: error.message,
      });

      if (isClosedError(error) || signal.aborted) {
        break;
      }
    }
  }

  return stats;
}

function isClosedError(error) {
  return /closed|aborted/i.test(error.message ?? '');
}

module.exports = {
  createEmptyStats,
  runTask,
};
