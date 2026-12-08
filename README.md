# Quiz Auto Solver

Chrome/Chromium extension that auto-fills Moodle/HTML quiz answers (radio, checkbox, text/select fill-in-the-blank) using an AI provider.

## Features

- Works on generic HTML quizzes and Moodle quiz pages
- Supports single-choice, multiple-choice, and fill-in-the-blank/text/select questions
- Popup controls: **Fill Answers**, **Stop**, and delay slider
- Keyboard shortcut: `Alt+Shift+Q` (press again to stop)
- Delay per question: `0-360s` (default `15s`, `0` = instant)
- Providers: Gemini, Groq, OpenAI, Anthropic
- API key stored locally in Chrome extension storage

## Install (Load Unpacked)

1. Clone/download this repo.
2. Open `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the `dist/` folder (or the repo root folder; `dist/` is the prebuilt extension)

## Configure

1. Open the extension **Options** page
2. Choose provider and paste API key
3. (Optional) set model and delay per question
4. Save

Default models:
- Gemini: `gemini-1.5-flash`
- Groq: `openai/gpt-oss-120b`
- OpenAI: `gpt-4o-mini`
- Anthropic: `claude-3-haiku-20240307`

## Use

1. Open a quiz page
2. Click the extension icon → **Fill Answers** (or press `Alt+Shift+Q`)
3. To stop mid-run, click **Stop** or press `Alt+Shift+Q` again

## Notes / Troubleshooting

- After reloading the extension, refresh the quiz page once.
- If shortcut doesn’t trigger, set it manually at `chrome://extensions/shortcuts`.
- Wrong answers can happen (model-dependent). Use a stronger model for better accuracy.
- `Permissions-Policy` warnings in the page console are usually from the website, not this extension.

## Development

Source files are in the repo root; prebuilt extension is in `dist/`.

```bash
npm install
npm run build
```

## Privacy

- Your API key is stored in Chrome `storage.sync`.
- Quiz text/options are sent only to the AI provider you configure.
- No analytics/tracking.

## Disclaimer

For educational purposes only. Use responsibly and follow your course/platform rules.
