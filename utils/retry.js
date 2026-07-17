const { sleep } = require('./sleep');

async function retry(fn, options = {}) {
  const {
    attempts = 3,
    delayMs = 2000,
    backoff = 1.5,
    signal,
    onRetry,
  } = options;

  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (signal?.aborted) {
      throw signal.reason ?? new Error('Operation aborted');
    }

    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;

      if (attempt === attempts) {
        break;
      }

      const waitMs = Math.round(delayMs * backoff ** (attempt - 1));
      onRetry?.(error, attempt, waitMs);
      await sleep(waitMs, signal);
    }
  }

  throw lastError;
}

module.exports = { retry };
