const DEFAULT_PROMPT = `You are answering a multiple-choice quiz. For each question, respond with ONLY the index number(s) of the correct option(s), starting from 0.

Question: {question}
Options:
{options}

Answer with ONLY the index number (e.g. 0) or indices array (e.g. [0,2]). No explanation.`;

async function callAI(provider, apiKey, model, questions, customPrompt) {
  const prompt = customPrompt || DEFAULT_PROMPT;

  const questionBlocks = questions.map((q, i) => {
    if (q.type === 'text' || q.type === 'select') {
      const opts = q.selectOptions ? `\nSelect options:\n${q.selectOptions.map(o => `- ${o.text} (value: ${o.value})`).join('\n')}` : '';
      const blanks = q.blankCount && q.blankCount > 1 ? `\nThis question has ${q.blankCount} blanks. Return an array of ${q.blankCount} answers in order.` : '';
      return `Q${i + 1} (fill-in-the-blank):\nQuestion: ${q.question}${opts}${blanks}\nAnswer with ONLY the exact text value${q.blankCount && q.blankCount > 1 ? 's as a JSON array' : ''}.`;
    }
    const optionsText = (q.options || []).map((opt, idx) => `${idx}: ${opt}`).join('\n');
    const kind = q.allowMultiple ? 'Multiple correct answers possible' : 'Single correct answer';
    return `Q${i + 1} (${kind}):\nQuestion: ${q.question}\nOptions:\n${optionsText}\nAnswer with ONLY the 0-based index${q.allowMultiple ? ' or JSON array of indices' : ''}.`;
  }).join('\n\n');

  const messages = `You are solving a quiz. Be precise and use context from the question.
Return ONLY a JSON array of answers in order, one entry per question.
- For single-choice: return one 0-based index number.
- For multiple-choice (checkboxes): return a JSON array of 0-based indices (all correct ones).
- For fill-in-the-blank/text: return the exact missing word/phrase to type (not option letters). If multiple blanks, return an array of strings.
- If a blank refers to another question number, infer the correct term from context; do not copy unrelated answers.
Example: [1, "algorithm", [0,2], ["H2O","CO2"]]

${questionBlocks}

Return ONLY the JSON array.`;

  if (provider === 'openai') return callOpenAI(apiKey, model, messages);
  if (provider === 'anthropic') return callAnthropic(apiKey, model, messages);
  if (provider === 'gemini') return callGemini(apiKey, model, messages);
  if (provider === 'groq') return callGroq(apiKey, model, messages);
  throw new Error(`Unknown provider: ${provider}`);
}

async function callOpenAI(apiKey, model, prompt) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an accurate quiz solver. Return only a JSON array of answers in order. No explanation.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0,
      max_tokens: 1024
    })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`OpenAI API error: ${err.error?.message || response.statusText}`);
  }
  const data = await response.json();
  return parseAIResponse(data.choices[0].message.content || '');
}

async function callAnthropic(apiKey, model, prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || 'claude-3-haiku-20240307',
      max_tokens: 1024,
      temperature: 0,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`Anthropic API error: ${err.error?.message || response.statusText}`);
  }
  const data = await response.json();
  return parseAIResponse(data.content?.[0]?.text || '');
}

async function callGemini(apiKey, model, prompt) {
  const modelName = model || 'gemini-1.5-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 1024 }
    })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`Gemini API error: ${err.error?.message || response.statusText}`);
  }
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return parseAIResponse(text);
}

async function callGroq(apiKey, model, prompt) {
  const modelName = model || 'openai/gpt-oss-120b';
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: 'You are an accurate quiz solver. Return only a JSON array of answers in order. No explanation.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0,
      max_tokens: 1024
    })
  });
  if (!response.ok) {
    const errText = await response.text();
    let err;
    try { err = JSON.parse(errText); } catch { err = { message: errText }; }
    const errorMsg = err.error?.message || err.message || err.error || response.statusText;
    throw new Error(`Groq API error: ${errorMsg}`);
  }
  const data = await response.json();
  const message = data.choices?.[0]?.message || {};
  const responseText = message.content || message.reasoning_content || message.reasoning || '';
  if (!responseText || !responseText.trim()) throw new Error('AI returned empty response');
  return parseAIResponse(responseText);
}

function parseAIResponse(text) {
  const trimmed = (text || '').trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  const answers = [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (/^(question|q\d+\s*:?\s*$|options?)/i.test(line) && !/\b(answer|:)\b/i.test(line)) continue;
    const answerMatch = line.match(/(?:answer|ans)\s*[:\-]\s*(.+)$/i);
    if (answerMatch) {
      const token = answerMatch[1].trim();
      try { answers.push(JSON.parse(token)); continue; } catch {}
      const n = Number(token);
      if (!Number.isNaN(n) && token !== '') { answers.push(n); continue; }
      answers.push(token.replace(/^["']|["']$/g, ''));
      continue;
    }
    try {
      const parsed = JSON.parse(line);
      if (Array.isArray(parsed)) { if (answers.length === 0) return parsed; answers.push(parsed); continue; }
      if (typeof parsed === 'number' || typeof parsed === 'string') { answers.push(parsed); continue; }
    } catch {}
    const cleaned = line.replace(/^(q\d+[:\.\)]\s*|question\s*\d+[:\.\)]\s*|\d+[:\.\)]\s*)/i, '').trim();
    const num = cleaned.match(/^-?\d+(\.\d+)?$/);
    if (num) { answers.push(Number(cleaned)); continue; }
    if (cleaned) answers.push(cleaned);
  }
  return answers;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SOLVE_QUIZ') {
    handleSolveQuiz(message.questions)
      .then(answers => sendResponse({ answers }))
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }
  if (message.type === 'TEST_API') {
    testAPI(message.provider, message.apiKey, message.model)
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }
  if (message.type === 'PING') sendResponse({ pong: true });
});

async function testAPI(provider, apiKey, model) {
  const testQuestions = [{ question: 'Test question: What is 2+2?', options: ['3', '4', '5', '6'], type: 'radio' }];
  await callAI(provider, apiKey, model, testQuestions, null);
}

async function handleSolveQuiz(questions) {
  const settings = await chrome.storage.sync.get(['apiKey', 'provider', 'model', 'customPrompt']);
  if (!settings.apiKey) throw new Error('API key not configured. Open extension options to set it.');
  const provider = settings.provider || 'gemini';
  const defaults = { openai: 'gpt-4o-mini', anthropic: 'claude-3-haiku-20240307', gemini: 'gemini-1.5-flash', groq: 'openai/gpt-oss-120b' };
  const model = settings.model || defaults[provider];
  return await callAI(provider, settings.apiKey, model, questions, settings.customPrompt || null);
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'trigger-solve') {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return;
      try {
        await chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_SOLVE' });
      } catch (e) {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_SOLVE' });
      }
    } catch (err) {}
  }
});
