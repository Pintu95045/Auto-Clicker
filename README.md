# Auto Clicker

Industrial-grade Playwright automation with a visual workflow builder UI.

## Setup

```bash
npm install
npx playwright install chromium
```

## Web UI (recommended)

```bash
npm run ui
```

Open **http://localhost:3000** in your browser.

### How to use the UI

1. **Target URL** — Enter the page to automate.
2. **Phone Numbers** — One per line or comma-separated.
3. **Automation Steps** — Build your flow step by step:
   - **Navigate** — Open a URL
   - **Click** — Click an element (e.g. `text=Forgot password?`)
   - **Fill Field** — Enter text (use `{{phone}}` for the current number)
   - **Wait** — Pause for N seconds
   - **Repeat (OTP loop)** — Repeat a click N times with wait between each
4. Click **Load OTP Template** to pre-fill the current OTP resend flow.
5. Click **Start Run** and watch live logs. Use **Stop** to cancel.

## CLI mode

```bash
npm start
```

Uses the default workflow in `config/defaultWorkflow.js`.

## Step examples

| Step | Example |
|------|---------|
| Click | `text=Forgot password?` |
| Fill | selector + `{{phone}}` |
| Wait | 60 seconds |
| Repeat | 5 times, wait 60s, click `text=Resend OTP` |

## Exit codes (CLI)

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | Partial failure |
| 2 | Fatal error |
