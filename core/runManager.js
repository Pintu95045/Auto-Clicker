const { EventEmitter } = require('events');
const { resolveFromRoot } = require('../utils/paths');
const { validateWorkflow } = require('../config/schema');
const { launchBrowser } = require('./browser');
const { createLogger } = require('./logger');
const { executeWorkflow } = require('./stepExecutor');

class RunManager extends EventEmitter {
  constructor() {
    super();
    this.status = 'idle';
    this.stats = null;
    this.error = null;
    this.logs = [];
    this.maxLogs = 500;
    this.abortController = null;
    this.browserSession = null;
    this.closing = false;
  }

  getState() {
    return {
      status: this.status,
      stats: this.stats,
      error: this.error,
      logs: this.logs,
    };
  }

  pushLog(entry) {
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
    this.emit('log', entry);
  }

  createRunLogger() {
    const logger = createLogger({ level: 'info', json: false });

    const wrap = (level, fn) => (message, meta) => {
      const entry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        meta: meta ?? null,
      };
      this.pushLog(entry);
      fn(message, meta);
    };

    return {
      debug: wrap('debug', logger.debug),
      info: wrap('info', logger.info),
      warn: wrap('warn', logger.warn),
      error: wrap('error', logger.error),
      child: (meta) => {
        const child = logger.child(meta);
        return {
          debug: wrap('debug', child.debug),
          info: wrap('info', child.info),
          warn: wrap('warn', child.warn),
          error: wrap('error', child.error),
          child: () => this.createRunLogger(),
        };
      },
    };
  }

  async start(workflowInput) {
    if (this.status === 'running') {
      throw new Error('A run is already in progress');
    }

    const workflow = validateWorkflow(workflowInput);
    this.status = 'running';
    this.stats = null;
    this.error = null;
    this.logs = [];
    this.abortController = new AbortController();
    this.closing = false;

    const logger = this.createRunLogger();
    const config = {
      browser: {
        headless: workflow.headless ?? false,
        userDataDir: resolveFromRoot('user-data'),
        slowMo: 0,
      },
      timings: {
        selectorTimeout: workflow.selectorTimeout ?? 15_000,
        navigationTimeout: workflow.navigationTimeout ?? 30_000,
      },
    };

    try {
      logger.info('Starting automation run', {
        url: workflow.url,
        phones: workflow.phones.length,
        steps: workflow.steps.length,
      });

      this.browserSession = await launchBrowser(config, logger);
      this.stats = await executeWorkflow(
        this.browserSession.page,
        workflow,
        logger,
        this.abortController.signal,
      );

      this.status = this.stats.failedPhones > 0 ? 'completed_with_errors' : 'completed';
      logger.info('Run finished', this.stats);
      this.emit('done', this.getState());
      return this.getState();
    } catch (error) {
      this.status = 'failed';
      this.error = error.message;
      logger.error('Run failed', { error: error.message });
      this.emit('done', this.getState());
      throw error;
    } finally {
      await this.closeBrowser('cleanup');
      this.abortController = null;
    }
  }

  async stop() {
    if (this.status !== 'running') {
      return this.getState();
    }

    this.pushLog({
      timestamp: new Date().toISOString(),
      level: 'warn',
      message: 'Stop requested',
      meta: null,
    });

    this.abortController?.abort(new Error('Stopped by user'));
    await this.closeBrowser('user_stop');
    this.status = 'stopped';
    this.emit('done', this.getState());
    return this.getState();
  }

  async closeBrowser(reason) {
    if (!this.browserSession || this.closing) {
      return;
    }

    this.closing = true;
    await this.browserSession.close(reason);
    this.browserSession = null;
  }
}

module.exports = {
  RunManager,
};
