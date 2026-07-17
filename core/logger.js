const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function createLogger(options = {}) {
  const level = LEVELS[options.level ?? 'info'] ?? LEVELS.info;
  const json = Boolean(options.json);
  const baseMeta = options.meta ?? {};

  function write(levelName, message, meta) {
    if ((LEVELS[levelName] ?? LEVELS.info) < level) {
      return;
    }

    const payload = {
      timestamp: new Date().toISOString(),
      level: levelName,
      message,
      ...(Object.keys(baseMeta).length ? { meta: baseMeta } : {}),
      ...(meta ? { meta: { ...baseMeta, ...meta } } : {}),
    };

    const stream = levelName === 'error' ? process.stderr : process.stdout;
    stream.write(`${json ? JSON.stringify(payload) : formatLine(payload)}\n`);
  }

  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
    child: (meta) =>
      createLogger({
        level: options.level,
        json: options.json,
        meta: { ...baseMeta, ...meta },
      }),
  };
}

function formatLine({ timestamp, level, message, meta }) {
  const metaSuffix = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] ${level.toUpperCase()} ${message}${metaSuffix}`;
}

module.exports = {
  createLogger,
};
