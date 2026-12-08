document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('settings-form');
  const providerSelect = document.getElementById('provider');
  const apiKeyInput = document.getElementById('api-key');
  const modelInput = document.getElementById('model');
  const customPromptInput = document.getElementById('custom-prompt');
  const solveDelayInput = document.getElementById('solve-delay');
  const solveDelayValue = document.getElementById('solve-delay-value');
  const toggleKeyBtn = document.getElementById('toggle-key');
  const testBtn = document.getElementById('test-btn');
  const statusEl = document.getElementById('status');

  const defaults = {
    gemini: 'gemini-1.5-flash',
    groq: 'openai/gpt-oss-120b',
    openai: 'gpt-4o-mini',
    anthropic: 'claude-3-haiku-20240307'
  };

  loadSettings();

  providerSelect.addEventListener('change', () => {
    const prevDefaults = Object.values(defaults);
    if (!modelInput.value || prevDefaults.includes(modelInput.value)) {
      modelInput.value = defaults[providerSelect.value] || '';
    }
  });

  solveDelayInput.addEventListener('input', () => {
    solveDelayValue.textContent = solveDelayInput.value;
  });

  toggleKeyBtn.addEventListener('click', () => {
    const type = apiKeyInput.type === 'password' ? 'text' : 'password';
    apiKeyInput.type = type;
    toggleKeyBtn.textContent = type === 'password' ? '👁' : '🙈';
  });

  testBtn.addEventListener('click', async () => {
    await testConnection();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSettings();
  });

  async function loadSettings() {
    const settings = await chrome.storage.sync.get([
      'provider', 'apiKey', 'model', 'customPrompt', 'solveDelaySec'
    ]);

    providerSelect.value = settings.provider || 'gemini';
    apiKeyInput.value = settings.apiKey || '';
    modelInput.value = settings.model || defaults[providerSelect.value] || '';
    customPromptInput.value = settings.customPrompt || '';
    const delay = Number.isFinite(settings.solveDelaySec) ? settings.solveDelaySec : 15;
    solveDelayInput.value = String(Math.min(360, Math.max(0, delay)));
    solveDelayValue.textContent = solveDelayInput.value;
  }

  async function saveSettings() {
    const delay = Math.min(360, Math.max(0, parseInt(solveDelayInput.value, 10) || 0));
    const settings = {
      provider: providerSelect.value,
      apiKey: apiKeyInput.value.trim(),
      model: modelInput.value.trim() || defaults[providerSelect.value],
      customPrompt: customPromptInput.value.trim() || null,
      solveDelaySec: delay
    };

    if (!settings.apiKey) {
      showStatus('API key is required', 'error');
      return;
    }

    await chrome.storage.sync.set(settings);
    showStatus('Settings saved successfully', 'success');
  }

  async function testConnection() {
    const apiKey = apiKeyInput.value.trim();
    const provider = providerSelect.value;
    const model = modelInput.value.trim() || defaults[provider];

    if (!apiKey) {
      showStatus('Enter API key first', 'error');
      return;
    }

    showStatus('Testing connection...', 'info');
    testBtn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TEST_API',
        provider,
        apiKey,
        model
      });

      if (response?.error) {
        showStatus(`Test failed: ${response.error}`, 'error');
      } else {
        showStatus('Connection successful!', 'success');
      }
    } catch (err) {
      showStatus(`Test failed: ${err.message}`, 'error');
    } finally {
      testBtn.disabled = false;
    }
  }

  function showStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.classList.remove('hidden');
  }
});