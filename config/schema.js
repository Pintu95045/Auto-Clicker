const STEP_TYPES = ['navigate', 'click', 'fill', 'wait', 'repeat'];

function parseList(value, fallback) {
  if (!value) {
    return fallback;
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value, fallback) {
  if (value === undefined || value === '') {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return parsed;
}

function parseBoolean(value, fallback) {
  if (value === undefined || value === '') {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function validateStep(step, path) {
  const errors = [];

  if (!step?.type || !STEP_TYPES.includes(step.type)) {
    errors.push(`${path}: type must be one of ${STEP_TYPES.join(', ')}`);
    return errors;
  }

  if (step.type === 'navigate') {
    if (!step.url) {
      errors.push(`${path}: navigate requires url`);
    }
  }

  if (step.type === 'click') {
    if (!step.selector) {
      errors.push(`${path}: click requires selector`);
    }
  }

  if (step.type === 'fill') {
    if (!step.selector) {
      errors.push(`${path}: fill requires selector`);
    }
    if (step.value === undefined || step.value === '') {
      errors.push(`${path}: fill requires value`);
    }
  }

  if (step.type === 'wait') {
    if (!Number.isFinite(Number(step.seconds)) || Number(step.seconds) < 0) {
      errors.push(`${path}: wait requires seconds >= 0`);
    }
  }

  if (step.type === 'repeat') {
    if (!Number.isFinite(Number(step.count)) || Number(step.count) < 1) {
      errors.push(`${path}: repeat requires count >= 1`);
    }
    if (!Array.isArray(step.steps) || step.steps.length === 0) {
      errors.push(`${path}: repeat requires at least one inner step`);
    } else {
      step.steps.forEach((innerStep, index) => {
        errors.push(...validateStep(innerStep, `${path}.steps[${index}]`));
      });
    }
  }

  return errors;
}

function validateWorkflow(workflow) {
  const errors = [];

  if (!workflow?.url) {
    errors.push('url is required');
  }

  if (!Array.isArray(workflow.phones) || workflow.phones.length === 0) {
    errors.push('phones must be a non-empty array');
  }

  if (!Array.isArray(workflow.steps) || workflow.steps.length === 0) {
    errors.push('steps must be a non-empty array');
  } else {
    workflow.steps.forEach((step, index) => {
      errors.push(...validateStep(step, `steps[${index}]`));
    });
  }

  if (errors.length > 0) {
    throw new Error(`Invalid workflow:\n- ${errors.join('\n- ')}`);
  }

  return workflow;
}

function validateConfig(config) {
  const errors = [];

  if (!config.url) {
    errors.push('url is required');
  }

  if (!Array.isArray(config.phones) || config.phones.length === 0) {
    errors.push('phones must be a non-empty array');
  }

  if (config.retry?.attempts !== undefined && config.retry.attempts < 1) {
    errors.push('retry.attempts must be >= 1');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid configuration:\n- ${errors.join('\n- ')}`);
  }

  return config;
}

module.exports = {
  STEP_TYPES,
  parseList,
  parseNumber,
  parseBoolean,
  validateConfig,
  validateWorkflow,
};
