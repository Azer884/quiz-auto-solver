# Quiz Auto Solver (Chrome Extension)

Educational-purpose Chrome/Chromium extension that helps auto-fill quiz answers on Moodle/HTML quiz pages using an AI provider.

Supports:
- Multiple choice (radio)
- Checkboxes (multiple answers)
- Fill-in-the-blank / text / textarea / select

## Install (Chrome / Edge / Brave)

No build required.

1. Download or clone this repository.
2. Open the extensions page:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
   - Brave: `brave://extensions/`
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked**.
5. Select the **`dist`** folder inside this project.

The extension should now appear in your extensions list.

## Setup (Required)

1. Click the extension icon → **Options** (or open extension details → Extension options).
2. Choose an AI provider: **Gemini**, **Groq**, **OpenAI**, or **Anthropic**.
3. Paste your API key.
4. (Optional) Choose model.
5. (Optional) Set **Delay per question** (`0-360` seconds, default `15`; `0` = instant).
6. Click **Save**.

## How to Use

1. Open a quiz page.
2. Click the extension icon → **Fill Answers**.
   - Or press **`Alt+Shift+Q`**.
3. To stop while it’s running, click **Stop** or press **`Alt+Shift+Q`** again.

## Notes

- After reloading/updating the extension, refresh the quiz page.
- If the shortcut does not work, set it manually at `chrome://extensions/shortcuts`.
- Accuracy depends on the model/provider and question clarity.
- Page console warnings like `Permissions-Policy...` usually come from the website, not this extension.

## Build From Source (Optional)

Source files are in the repo root; prebuilt extension is in `dist/`.

```bash
npm install
npm run build
```

Then load/reload the `dist/` folder in `chrome://extensions/`.

## Privacy

- API key is stored locally in Chrome extension storage (`storage.sync`).
- Quiz content is sent only to the AI provider you configure.
- No analytics or tracking.

## Disclaimer

For educational purposes only. Use responsibly and follow your course/platform rules.
