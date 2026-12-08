document.addEventListener('DOMContentLoaded', async () => {
  const solveBtn = document.getElementById('solve-btn');
  const stopBtn = document.getElementById('stop-btn');
  const delayInput = document.getElementById('delay');
  const delayValue = document.getElementById('delay-value');

  const settings = await chrome.storage.sync.get(['solveDelaySec']);
  const delay = Number.isFinite(settings.solveDelaySec) ? settings.solveDelaySec : 15;
  delayInput.value = String(Math.min(360, Math.max(0, delay)));
  delayValue.textContent = delayInput.value;

  delayInput.addEventListener('input', async () => {
    delayValue.textContent = delayInput.value;
    const solveDelaySec = Math.min(360, Math.max(0, parseInt(delayInput.value, 10) || 0));
    await chrome.storage.sync.set({ solveDelaySec });
  });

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
