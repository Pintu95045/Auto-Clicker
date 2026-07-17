const stepsList = document.getElementById('stepsList');
const targetUrl = document.getElementById('targetUrl');
const phonesInput = document.getElementById('phones');
const headlessInput = document.getElementById('headless');
const stepTypeSelect = document.getElementById('stepTypeSelect');
const addStepBtn = document.getElementById('addStepBtn');
const loadTemplateBtn = document.getElementById('loadTemplateBtn');
const runBtn = document.getElementById('runBtn');
const stopBtn = document.getElementById('stopBtn');
const logOutput = document.getElementById('logOutput');
const statusBadge = document.getElementById('statusBadge');
const runSummary = document.getElementById('runSummary');

let steps = [];
let logStream = null;

const STEP_LABELS = {
  navigate: 'Navigate',
  click: 'Click',
  fill: 'Fill Field',
  wait: 'Wait',
  repeat: 'Repeat Loop',
};

function createStep(type) {
  const base = { type, label: STEP_LABELS[type] };

  switch (type) {
    case 'navigate':
      return { ...base, url: targetUrl.value || '' };
    case 'click':
      return { ...base, selector: '' };
    case 'fill':
      return { ...base, selector: '', value: '{{phone}}' };
    case 'wait':
      return { ...base, seconds: 60 };
    case 'repeat':
      return {
        ...base,
        count: 5,
        waitBetweenSeconds: 60,
        steps: [{ type: 'click', label: 'Resend OTP', selector: 'text=Resend OTP' }],
      };
    default:
      return base;
  }
}

function renderSteps() {
  stepsList.innerHTML = '';

  steps.forEach((step, index) => {
    const card = document.createElement('div');
    card.className = 'step-card';
    card.innerHTML = `
      <div class="step-card-header">
        <div>
          <span class="step-type-badge">${STEP_LABELS[step.type]}</span>
          <strong> Step ${index + 1}</strong>
        </div>
        <div class="step-actions">
          <button type="button" class="btn btn-icon" data-action="up" data-index="${index}" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-icon" data-action="down" data-index="${index}" ${index === steps.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-icon" data-action="remove" data-index="${index}">✕</button>
        </div>
      </div>
      <div class="step-grid">${renderStepFields(step, index)}</div>
    `;
    stepsList.appendChild(card);
  });

  bindStepEvents();
}

function renderStepFields(step, index) {
  const labelField = `
    <label class="field full">
      <span>Step Label</span>
      <input type="text" data-index="${index}" data-field="label" value="${escapeAttr(step.label || '')}" />
    </label>
  `;

  if (step.type === 'navigate') {
    return `
      ${labelField}
      <label class="field full">
        <span>URL</span>
        <input type="url" data-index="${index}" data-field="url" value="${escapeAttr(step.url || '')}" placeholder="Uses target URL if empty" />
      </label>
    `;
  }

  if (step.type === 'click') {
    return `
      ${labelField}
      <label class="field full">
        <span>Selector</span>
        <input type="text" data-index="${index}" data-field="selector" value="${escapeAttr(step.selector || '')}" placeholder="text=Forgot password?" />
        <div class="hint">Playwright selector, e.g. text=Send OTP or css selector</div>
      </label>
    `;
  }

  if (step.type === 'fill') {
    return `
      ${labelField}
      <label class="field">
        <span>Field Selector</span>
        <input type="text" data-index="${index}" data-field="selector" value="${escapeAttr(step.selector || '')}" />
      </label>
      <label class="field">
        <span>Value</span>
        <input type="text" data-index="${index}" data-field="value" value="${escapeAttr(step.value || '{{phone}}')}" />
        <div class="hint">Use {{phone}} for current phone number</div>
      </label>
    `;
  }

  if (step.type === 'wait') {
    return `
      ${labelField}
      <label class="field">
        <span>Wait Time (seconds)</span>
        <input type="number" min="0" data-index="${index}" data-field="seconds" value="${Number(step.seconds ?? 0)}" />
      </label>
    `;
  }

  if (step.type === 'repeat') {
    const inner = step.steps?.[0] ?? { selector: '', label: 'Resend OTP' };
    return `
      ${labelField}
      <label class="field">
        <span>How many times</span>
        <input type="number" min="1" data-index="${index}" data-field="count" value="${Number(step.count ?? 1)}" />
      </label>
      <label class="field">
        <span>Wait between repeats (seconds)</span>
        <input type="number" min="0" data-index="${index}" data-field="waitBetweenSeconds" value="${Number(step.waitBetweenSeconds ?? 0)}" />
      </label>
      <div class="inner-steps full">
        <label class="field full">
          <span>Action inside loop (click selector)</span>
          <input type="text" data-index="${index}" data-inner-field="selector" value="${escapeAttr(inner.selector || '')}" placeholder="text=Resend OTP" />
        </label>
      </div>
    `;
  }

  return labelField;
}

function bindStepEvents() {
  stepsList.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.index);
      const action = button.dataset.action;

      if (action === 'remove') {
        steps.splice(index, 1);
      } else if (action === 'up' && index > 0) {
        [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]];
      } else if (action === 'down' && index < steps.length - 1) {
        [steps[index + 1], steps[index]] = [steps[index], steps[index + 1]];
      }

      renderSteps();
    });
  });

  stepsList.querySelectorAll('[data-field]').forEach((input) => {
    input.addEventListener('input', () => {
      const index = Number(input.dataset.index);
      const field = input.dataset.field;
      const step = steps[index];

      if (field === 'seconds' || field === 'count' || field === 'waitBetweenSeconds') {
        step[field] = Number(input.value);
      } else {
        step[field] = input.value;
      }
    });
  });

  stepsList.querySelectorAll('[data-inner-field]').forEach((input) => {
    input.addEventListener('input', () => {
      const index = Number(input.dataset.index);
      const field = input.dataset.innerField;
      const step = steps[index];

      if (!step.steps?.[0]) {
        step.steps = [{ type: 'click', label: step.label || 'Repeat action', selector: '' }];
      }

      step.steps[0][field] = input.value;
      step.steps[0].type = 'click';
    });
  });
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function parsePhones(raw) {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildWorkflow() {
  const url = targetUrl.value.trim();
  const phones = parsePhones(phonesInput.value);

  if (!url) {
    throw new Error('Target URL is required');
  }

  if (phones.length === 0) {
    throw new Error('At least one phone number is required');
  }

  if (steps.length === 0) {
    throw new Error('Add at least one automation step');
  }

  const workflowSteps = steps.map((step) => {
    const copy = structuredClone(step);

    if (copy.type === 'navigate' && !copy.url) {
      copy.url = url;
    }

    if (copy.type === 'repeat' && copy.steps?.[0]) {
      copy.steps[0].label = copy.steps[0].label || copy.label;
    }

    return copy;
  });

  return {
    url,
    phones,
    headless: headlessInput.checked,
    steps: workflowSteps,
  };
}

function appendLog(entry) {
  const line = document.createElement('div');
  line.className = `log-line ${entry.level}`;
  line.innerHTML = `
    <span class="time">[${entry.timestamp}]</span>
    <span class="level">${entry.level.toUpperCase()}</span>
    ${escapeHtml(entry.message)}
    ${entry.meta ? `<span class="hint"> ${escapeHtml(JSON.stringify(entry.meta))}</span>` : ''}
  `;
  logOutput.appendChild(line);
  logOutput.scrollTop = logOutput.scrollHeight;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function setStatus(status) {
  statusBadge.textContent = status.replace(/_/g, ' ');
  statusBadge.className = `badge badge-${status}`;
}

function setRunning(isRunning) {
  runBtn.disabled = isRunning;
  stopBtn.disabled = !isRunning;
}

function showSummary(state) {
  if (!state.stats) {
    return;
  }

  runSummary.classList.remove('hidden');
  runSummary.innerHTML = `
    <strong>Run Summary</strong><br />
    Completed: ${state.stats.completedPhones}/${state.stats.totalPhones}<br />
    Failed: ${state.stats.failedPhones}
  `;
}

function connectLogStream() {
  if (logStream) {
    logStream.close();
  }

  logStream = new EventSource('/api/logs/stream');

  logStream.onmessage = (event) => {
    appendLog(JSON.parse(event.data));
  };

  logStream.addEventListener('done', (event) => {
    const state = JSON.parse(event.data);
    setStatus(state.status);
    setRunning(false);
    showSummary(state);
  });
}

async function loadTemplate() {
  const response = await fetch('/api/template');
  const template = await response.json();

  targetUrl.value = template.url;
  phonesInput.value = template.phones.join('\n');
  headlessInput.checked = Boolean(template.headless);
  steps = structuredClone(template.steps);
  renderSteps();
}

async function startRun() {
  try {
    const workflow = buildWorkflow();
    logOutput.innerHTML = '';
    runSummary.classList.add('hidden');
    setStatus('running');
    setRunning(true);
    connectLogStream();

    const response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workflow),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to start run');
    }
  } catch (error) {
    setRunning(false);
    setStatus('failed');
    appendLog({
      timestamp: new Date().toISOString(),
      level: 'error',
      message: error.message,
    });
  }
}

async function stopRun() {
  await fetch('/api/stop', { method: 'POST' });
}

addStepBtn.addEventListener('click', () => {
  steps.push(createStep(stepTypeSelect.value));
  renderSteps();
});

loadTemplateBtn.addEventListener('click', loadTemplate);
runBtn.addEventListener('click', startRun);
stopBtn.addEventListener('click', stopRun);

targetUrl.addEventListener('change', () => {
  steps.forEach((step) => {
    if (step.type === 'navigate' && (!step.url || step.url === step._lastTargetUrl)) {
      step.url = targetUrl.value;
    }
    step._lastTargetUrl = targetUrl.value;
  });
  renderSteps();
});

loadTemplate();
