# Quiz Auto Solver (Chrome Extension)

Educational-purpose Chrome/Chromium extension for auto-solving Moodle/HTML quiz questions with an AI provider.

This version is based on a MoodleGPT-style flow (question-click solving) and includes Groq + XMUM Moodle support.

## Supports

- Moodle quiz pages (`mod/quiz/attempt.php`), including `https://l.xmu.edu.my/`
- Multiple choice (radio)
- Checkboxes (multiple answers)
- Text / number / textarea
- Select dropdowns
- Content-editable/Atto-style answers (best effort)

## Install

No build is required: the ready-to-load extension is in `dist/`.

Supported browsers (Chromium): Chrome, Edge, Brave (others untested). Not supported on Firefox/Safari/mobile.

1. Get the files (clone/download ZIP) and keep the folder in a permanent location.
2. Open your extensions page (`chrome://extensions/`, `edge://extensions/`, or `brave://extensions/`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the **`dist/`** folder.
5. (WSL on Windows) Prefer copying `dist/` to a Windows folder and loading that copy:

```bash
mkdir -p /mnt/c/Users/<you>/quiz-auto-solver
cp -r dist/. /mnt/c/Users/<you>/quiz-auto-solver/
```

## Setup

1. Click the extension icon to open **Quiz Auto Solver** settings.
2. Choose provider:
   - **Groq API** (default): get key at https://console.groq.com
   - **OpenAI API**: https://platform.openai.com
   - **Ollama local**: local Ollama/proxy setup
3. Paste API key (required for Groq/OpenAI).
4. Default model is `openai/gpt-oss-120b` (Groq). You can change it.
5. Adjust mode/options and click **Save**.

### Default settings

- Provider: Groq
- Model: `openai/gpt-oss-120b`
- Base URL: `https://api.groq.com/openai/v1`
- Options ON: `Typing effect`, `Mouseover effect`, `Request timeout`
- Options OFF: `Console logs`, `Title indication`, `Cursor indication`, `Infinite try`, `Save history`

## How to Use

1. Open a quiz attempt page (e.g. XMUM Moodle quiz).
2. Make sure the extension is configured and saved.
3. Click the question text to solve/fill that question (MoodleGPT behavior).
4. If a **Code** is set in Advanced settings, type that code on the page to toggle activation; if empty, it activates automatically.

## Advanced / Options

- **Code**: secret key sequence to toggle activation on the page.
- **Base URL**: API endpoint (Groq default prefilled).
- **Console logs**: debug logs in DevTools.
- **Title/Cursor indication**: visual status indicators.
- **Typing/Mouseover effect**: more human-like input/selection behavior.
- **Infinite try**: allow retrying the same question.
- **Save history**: include previous Q/A context in later requests.

## Notes

- After reloading/updating the extension, refresh the quiz page.
- `401 Incorrect API key` usually means wrong provider/key mismatch (e.g. Groq key used with OpenAI provider).
- Groq model choice: `openai/gpt-oss-120b` is a strong default for quality/reasoning; `openai/gpt-oss-20b` or `llama-3.1-8b-instant` may be faster/cheaper.
- Accuracy depends on the model/provider and question clarity.

## Build From Source (Optional)

```bash
npm install
npm run fastBuild
```

This rebuilds `extension/` bundles. The unpacked extension can be loaded from `extension/` or `dist/` (this repo keeps `dist/` synced to loadable files).

## Privacy

- Settings/API key are stored in Chrome extension storage.
- Quiz content is sent only to the configured provider.
- No analytics or tracking.

## Disclaimer

For educational/research purposes only. You are responsible for how you use this tool and for following your institution's rules.
