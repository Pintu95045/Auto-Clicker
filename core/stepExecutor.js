const { sleep } = require('../utils/sleep');

function resolveValue(value, context) {
  if (typeof value !== 'string') {
    return value;
  }

  return value.replace(/\{\{phone\}\}/g, context.phone ?? '');
}

async function executeStep(page, step, context, logger, signal) {
  const label = step.label || step.type;

  switch (step.type) {
    case 'navigate': {
      const url = step.url || context.url;
      logger.info(`Navigate: ${url}`, { step: label });
      await page.goto(url, { waitUntil: 'domcontentloaded', signal });
      break;
    }

    case 'click': {
      logger.info(`Click: ${step.selector}`, { step: label });
      if (step.waitForSelector !== false) {
        await page.waitForSelector(step.selector, { signal });
      }
      await page.click(step.selector, { signal });
      break;
    }

    case 'fill': {
      const value = resolveValue(step.value, context);
      logger.info(`Fill: ${step.selector}`, { step: label, value });
      await page.waitForSelector(step.selector, { signal });
      await page.fill(step.selector, value, { signal });
      break;
    }

    case 'wait': {
      const ms = Number(step.seconds) * 1000;
      logger.info(`Wait: ${step.seconds}s`, { step: label });
      await sleep(ms, signal);
      break;
    }

    case 'repeat': {
      const count = Number(step.count);
      const waitBetweenMs = Number(step.waitBetweenSeconds ?? 0) * 1000;

      for (let i = 1; i <= count; i++) {
        if (signal.aborted) {
          throw signal.reason ?? new Error('Task aborted');
        }

        logger.info(`Repeat ${i}/${count}`, { step: label });

        for (const innerStep of step.steps) {
          await executeStep(page, innerStep, context, logger, signal);
        }

        if (i < count && waitBetweenMs > 0) {
          await sleep(waitBetweenMs, signal);
        }
      }
      break;
    }

    default:
      throw new Error(`Unknown step type: ${step.type}`);
  }
}

async function executeWorkflow(page, workflow, logger, signal) {
  const stats = {
    totalPhones: workflow.phones.length,
    completedPhones: 0,
    failedPhones: 0,
    failures: [],
  };

  for (const phone of workflow.phones) {
    if (signal.aborted) {
      break;
    }

    const phoneLogger = logger.child({ phone });

    try {
      phoneLogger.info('Processing phone');

      for (const step of workflow.steps) {
        await executeStep(
          page,
          step,
          { phone, url: workflow.url },
          phoneLogger,
          signal,
        );
      }

      stats.completedPhones += 1;
      phoneLogger.info('Phone completed');
    } catch (error) {
      stats.failedPhones += 1;
      stats.failures.push({ phone, error: error.message });
      phoneLogger.error('Phone failed', { error: error.message });

      if (/closed|aborted/i.test(error.message ?? '')) {
        break;
      }
    }
  }

  return stats;
}

module.exports = {
  executeStep,
  executeWorkflow,
};
