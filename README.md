# Quiz Auto Solver (Chrome Extension)

Educational-purpose Chrome/Chromium extension that helps auto-fill quiz answers on Moodle/HTML quiz pages using an AI provider.

Supports:
- Multiple choice (radio)
- Checkboxes (multiple answers)
- Fill-in-the-blank / text / textarea / select

## Install

No build is required: the ready-to-load extension is in the `dist/` folder.

### Supported browsers

| Browser | Supported | Extensions page |
|---|---|---|
| Google Chrome | Yes | `chrome://extensions/` |
| Microsoft Edge | Yes | `edge://extensions/` |
| Brave | Yes | `brave://extensions/` |
| Opera | Chromium-based, untested | `opera://extensions/` |
| Vivaldi | Chromium-based, untested | `vivaldi://extensions/` |
| Firefox, Safari | No | |
| Chrome on Android / iOS | No | |

### Step 1: Get the files

Pick one option. If the repository is private, you must be signed in to a GitHub account with access.

**Option A: Download ZIP (no tools needed)**

1. On the repository page, click **Code** → **Download ZIP**.
2. Extract the ZIP. Do not load it while it is still zipped.
3. Move the extracted folder to a permanent place. The browser reads the extension from this folder every time, so do not delete or move it later.

**Option B: Git**

```bash
git clone https://github.com/Azer884/quiz-auto-solver.git
```

**Option C: GitHub CLI**

```bash
gh repo clone Azer884/quiz-auto-solver
```

### Step 2: Load the extension

These steps are the same on Windows, macOS, Linux, and ChromeOS.

1. Open the extensions page of your browser (see the table above).
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the **`dist`** folder, not the repository root.
5. (Optional) Pin the extension from the toolbar's extensions menu so the icon stays visible.
6. Refresh any quiz tab that was already open.

### Special cases

**Files are inside WSL (Windows)**

The Windows browser may fail to load or reload an extension from a `\\wsl$` path. Copy `dist/` to a Windows folder, then load that copy. Run this from the repository folder inside WSL, and replace `<you>` with your Windows user name:

```bash
mkdir -p /mnt/c/Users/<you>/quiz-auto-solver
cp -r dist/. /mnt/c/Users/<you>/quiz-auto-solver/
```

Run the `cp` command again after every update.

**Incognito / InPrivate windows**

Open the extension's **Details** page and turn on **Allow in Incognito** (Edge: **Allow in InPrivate**).

**Local HTML files (`file://`)**

Open the extension's **Details** page and turn on **Allow access to file URLs**.

**Work or school computer**

If **Developer mode** or **Load unpacked** is disabled, your organization's policy blocks unpacked extensions.

### Update

1. Run `git pull`. If you used the ZIP, download it again and replace the files in the same folder.
2. On the extensions page, click the reload icon on the extension card.
3. Refresh the quiz tab.

### Uninstall

1. On the extensions page, click **Remove** on the extension card.
2. Delete the downloaded folder.

### Installation problems

| Problem | Fix |
|---|---|
| "Manifest file is missing or unreadable" | Select the `dist` folder. After a ZIP download it can be nested one level deeper. |
| Extension disappeared or shows errors after a restart | The folder was moved or deleted. Load `dist` again. |
| Nothing happens on a page | Refresh the page. Extensions cannot run on `chrome://` pages or the Chrome Web Store. |
| Shortcut does nothing | Set it on `chrome://extensions/shortcuts` (use your browser's prefix). |

## Setup (Required)

1. Right-click the extension icon → **Options** (or open the extension's **Details** page → **Extension options**).
2. Choose an AI provider and create an API key:
   - **Gemini**: https://aistudio.google.com (free tier)
   - **Groq**: https://console.groq.com (free tier)
   - **OpenAI**: https://platform.openai.com (paid)
   - **Anthropic**: https://console.anthropic.com (paid)
3. Paste your API key.
4. (Optional) Choose a model.
5. (Optional) Set **Delay per question** (`0-360` seconds, default `15`; `0` = instant).
6. Click **Test Connection**, then **Save Settings**.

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

## Disclaimer!

I hereby declare that I am not responsible for any misuse or illegal activities carried out using my program. The code is provided for educational and research purposes only, and any use of it outside of these purposes is at the user's own risk.
