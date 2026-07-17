const { launchBrowser } = require('./browser');
const { createLogger } = require('./logger');
const { executeWorkflow } = require('./stepExecutor');
const { validateWorkflow } = require('../config/schema');

const EXIT = {
  SUCCESS: 0,
  PARTIAL_FAILURE: 1,
  FATAL: 2,
};

async function runApp(workflowInput) {
  const workflow = validateWorkflow(workflowInput);
  const logger = createLogger(workflow.logging ?? { level: 'info', json: false });
  const abortController = new AbortController();
  let browserSession;
  let closing = false;

  const config = {
    browser: {
      headless: workflow.headless ?? false,
      userDataDir: workflow.browser?.userDataDir,
      slowMo: workflow.browser?.slowMo ?? 0,
    },
    timings: {
      selectorTimeout: workflow.selectorTimeout ?? 15_000,
      navigationTimeout: workflow.navigationTimeout ?? 30_000,
    },
  };

  const closeBrowser = async (reason) => {
    if (!browserSession || closing) {
      return;
    }

    closing = true;
    await browserSession.close(reason);
    browserSession = null;
  };

  const shutdown = async (reason) => {
    if (abortController.signal.aborted) {
      return;
    }

    logger.warn('Shutdown requested', { reason });
    abortController.abort(new Error(reason));
    await closeBrowser(reason);
  };

  const onSignal = (signal) => {
    shutdown(signal)
      .catch((error) => logger.error('Shutdown failed', { error: error.message }))
      .finally(() => process.exit(EXIT.SUCCESS));
  };

  process.once('SIGINT', () => onSignal('SIGINT'));
  process.once('SIGTERM', () => onSignal('SIGTERM'));

  try {
    browserSession = await launchBrowser(config, logger);
    const stats = await executeWorkflow(
      browserSession.page,
      workflow,
      logger,
      abortController.signal,
    );

    logger.info('Run complete', stats);

    if (stats.failedPhones > 0) {
      return EXIT.PARTIAL_FAILURE;
    }

    return EXIT.SUCCESS;
  } catch (error) {
    logger.error('Fatal run error', { error: error.message });
    return EXIT.FATAL;
  } finally {
    await closeBrowser('cleanup');
  }
}

module.exports = {
  EXIT,
  runApp,
};
