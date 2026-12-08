---
name: quiz-auto-solver
description: Chrome extension that auto-fills quiz checkboxes using AI when pressing Ctrl+]. Works on generic HTML forms. Use when you need to automatically answer checkbox-based quizzes on any website.
---

# Quiz Auto Solver Skill

This skill creates a Chrome Manifest V3 extension that:
- Listens for `Ctrl+]` keypress
- Detects quiz questions and checkbox options on the page
- Sends question text to an AI API (OpenAI/Anthropic)
- Automatically checks the correct checkboxes

## Files Created

```
quiz-auto-solver/
├── manifest.json          # Chrome extension manifest (MV3)
├── content.js             # Content script - runs on pages
├── background.js          # Service worker - handles API calls
├── options.html           # Settings page for API key
├── options.js             # Options page logic
├── styles.css             # Optional UI indicators
└── README.md              # Installation instructions
```

## Installation

1. Run `npm run build` in this skill directory (creates `dist/` folder)
2. Open Chrome → `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" → select the `dist/` folder
5. Click extension icon → "Options" → enter your API key
6. On any quiz page, press `Ctrl+]` to auto-fill checkboxes

## Usage

- Press `Ctrl+]` on any page with checkbox-based quizzes
- Extension finds `<input type="checkbox">` elements near question text
- Sends questions to configured AI provider
- Checks the checkboxes matching AI's answer

## Configuration

Options page lets you set:
- AI Provider: OpenAI or Anthropic
- API Key: Your provider API key
- Model: e.g., `gpt-4o-mini`, `claude-3-haiku-20240307`
- Custom prompt template (optional)

## How It Works

1. **Content script** (`content.js`) listens for `keydown` event on `Ctrl+]`
2. **Quiz detection** finds all checkboxes and their associated labels/questions
3. **Question extraction** builds context: question text + all option texts
4. **Background script** (`background.js`) calls AI API with structured prompt
5. **Response parsing** maps AI answer back to checkbox indices
6. **Auto-fill** checks the matching checkboxes programmatically

## API Prompt Template

Default prompt sent to AI:
```
You are answering a multiple-choice quiz. For each question, respond with ONLY the letter(s) of the correct option(s), e.g., "A" or "A,C".

Question: {question_text}
Options:
{option_list}

Answer:
```

## Development

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Watch for changes during development
npm run dev
```

## Permissions Required

- `activeTab` - Access current tab on shortcut press
- `scripting` - Inject content script
- `storage` - Save API key/settings
- `host_permissions: ["<all_urls>"]` - Work on any site

## Security Notes

- API key stored locally in Chrome `storage.sync` (encrypted)
- No data sent except question text to your chosen AI provider
- Content script only runs on user-triggered shortcut
- No tracking or analytics

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Shortcut doesn't work | Check `chrome://extensions/shortcuts` - ensure Ctrl+] not taken |
| No checkboxes found | Extension looks for `<input type="checkbox">` with nearby text |
| Wrong answers | Adjust prompt in options; some quizzes need context |
| API errors | Verify API key, quota, and model name in options |

## Customization

Edit `content.js` to:
- Change shortcut key (default: `Ctrl+]`)
- Modify quiz detection logic for specific sites
- Add visual feedback (highlight answered questions)

Edit `background.js` to:
- Support different AI providers
- Change prompt template
- Add caching for repeated questions