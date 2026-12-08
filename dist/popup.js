document.addEventListener('DOMContentLoaded', async () => {
  const solveBtn = document.getElementById('solve-btn');
  const stopBtn = document.getElementById('stop-btn');
  const delayInput = document.getElementById('delay');
  const delayNumber = document.getElementById('delay-number');

  const settings = await chrome.storage.sync.get(['solveDelaySec']);
  const delay = Number.isFinite(settings.solveDelaySec) ? settings.solveDelaySec : 15;
  const clamped = Math.min(360, Math.max(0, parseInt(delay, 10) || 0));
  delayInput.value = String(clamped);
  delayNumber.value = String(clamped);

  async function setDelay(v) {
    const solveDelaySec = Math.min(360, Math.max(0, parseInt(v, 10) || 0));
    delayInput.value = String(solveDelaySec);
    delayNumber.value = String(solveDelaySec);
    await chrome.storage.sync.set({ solveDelaySec });
  }

  delayInput.addEventListener('input', () => setDelay(delayInput.value));
  delayNumber.addEventListener('input', () => setDelay(delayNumber.value));

  const status = document.createElement('div');
  status.style.cssText = 'margin-top:8px;font-size:12px;color:#dc2626;min-height:16px;word-break:break-word;';
  document.body.appendChild(status);

  async function sendToTab(msg) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('No active tab');
    try {
      await chrome.tabs.sendMessage(tab.id, msg);
      return;
    } catch (e) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      await chrome.tabs.sendMessage(tab.id, msg);
    }
  }

  solveBtn.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await sendToTab({ type: 'TRIGGER_SOLVE' });
      window.close();
    } catch (e) {
      status.textContent = e && e.message ? e.message : String(e);
    }
  });

  stopBtn.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await sendToTab({ type: 'STOP_SOLVE' });
      window.close();
    } catch (e) {
      status.textContent = e && e.message ? e.message : String(e);
    }
  });
});
