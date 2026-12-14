(function() {
  'use strict';
  try { window.__quizAutoSolverLoaded = true; } catch (e) {}

  let isProcessing = false;
  let stopRequested = false;
  const SOLVE_SHORTCUT = { ctrl: true, shift: true, key: 'q' };
  const DEBUG = false;
  const log = (...args) => {}; 

  function getQuizQuestions() {
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    const radios = document.querySelectorAll('input[type="radio"]');
    const allInputs = [...checkboxes, ...radios];
    const questions = [];

    allInputs.forEach((input, index) => {
      if (isQuizInput(input)) {
        const questionText = findQuestionText(input);
        const optionText = findOptionText(input);

        if (questionText && optionText) {
          questions.push({
            index,
            element: input,
            question: questionText,
            option: optionText,
            name: input.name || `input_${index}`,
            type: input.type
          });
        }
      }
    });

    const grouped = groupByQuestion(questions);
    const textQuestions = getTextQuestions();
    // avoid duplicates by question text+element
    const seenEls = new Set();
    for (const g of grouped) for (const e of g.elements) seenEls.add(e.element);
    const filteredText = textQuestions.filter(g => !g.elements.some(e => seenEls.has(e.element)));
    return [...grouped, ...filteredText];
  }

  function getTextQuestions() {
    const selectors = [
      '.que input[type="text"]',
      '.que input:not([type])',
      '.que textarea',
      '.que.shortanswer input',
      '.que.numerical input',
      '.que.calculated input',
      '.que.calculatedsimple input',
      '.que.calculatedmulti input',
      '.formulation input[type="text"]',
      '.formulation textarea',
      '.formulation select'
    ];
    const nodes = Array.from(document.querySelectorAll(selectors.join(',')));
    const seen = new Set();
    const out = [];

    for (const el of nodes) {
      if (seen.has(el)) continue;
      seen.add(el);
      if (el.type === 'hidden' || el.disabled || el.readOnly) continue;
      if (el.type === 'submit' || el.type === 'button' || el.type === 'image' || el.type === 'file') continue;
      const name = (el.name||'').toLowerCase();
      if (name.includes(':sequencecheck') || name.includes(':flagged')) continue;
      if (el.closest('.answer') && (el.type === 'radio' || el.type === 'checkbox')) continue;
      const que = el.closest('.que');
      if (!que) continue;
      if (el.type === 'radio' || el.type === 'checkbox') continue;
      let question = findMoodleQuestionText(el) || cleanQuestionText(que.querySelector('.qtext')?.textContent || que.textContent || '');
      // include surrounding sentence/label context for blanks
      const label = el.closest('label');
      const ctx = cleanQuestionText((label?.textContent || el.parentElement?.textContent || '').trim());
      if (ctx && ctx.length > question.length && ctx.includes('_____')) question = ctx;
      if (!question) continue;

      // group by question block + element
      const key = question.substring(0, 120) + '::' + (el.name || el.id || Math.random());
      out.push({
        question,
        options: [],
        elements: [{ element: el, index: 0 }],
        type: el.tagName === 'SELECT' ? 'select' : 'text',
        name: el.name || el.id || key
      });
    }

    // merge multiple blanks within same question into one question with multiple text elements
    const merged = new Map();
    for (const item of out) {
      const k = item.question.substring(0, 120);
      if (!merged.has(k)) {
        merged.set(k, { question: item.question, options: [], elements: [], type: item.type });
      }
      const g = merged.get(k);
      // avoid duplicate elements
      if (!g.elements.some(e => e.element === item.elements[0].element)) {
        g.elements.push({ element: item.elements[0].element, index: g.elements.length });
      }
      if (item.type === 'select') g.type = 'select';
    }
    return Array.from(merged.values());
  }

  function isQuizInput(input) {
    const isCheckbox = input.type === 'checkbox';
    const isRadio = input.type === 'radio';
    
    const moodleContainer = input.closest('.que, .que-multichoice, .question, .qtype_multichoice, [class*="multichoice"], .answer, .que.single, .que.truefalse, .que.multiple');
    log('isQuizInput check:', { type: input.type, name: input.name, id: input.id, moodleContainer: !!moodleContainer, containerClass: moodleContainer?.className });
    if (moodleContainer) return true;

    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) return true;

    const container = input.closest('fieldset, .question, [role="group"], form');
    if (container) {
      const siblingInputs = container.querySelectorAll(`input[type="${input.type}"]`);
      if (siblingInputs.length > 1) return true;
    }

    return false;
  }

  function findQuestionText(input) {
    log('findQuestionText for:', input.type, input.name);
    const moodleQuestion = findMoodleQuestionText(input);
    if (moodleQuestion) {
      log('Found moodle question:', moodleQuestion.substring(0, 100));
      return moodleQuestion;
    }

    let current = input.parentElement;
    let depth = 0;

    while (current && depth < 8) {
      const text = current.textContent?.trim();
      if (text && text.length > 10 && text.length < 1000) {
        const hasOtherInputs = current.querySelectorAll('input[type="checkbox"], input[type="radio"]').length > 1;
        const isQuestionContainer = current.tagName === 'FIELDSET' || 
          current.classList.contains('question') || 
          current.classList.contains('que') ||
          current.classList.contains('qtext') ||
          current.getAttribute('role') === 'group';
        if (hasOtherInputs || isQuestionContainer) {
          log('Found question via traversal:', text.substring(0, 100));
          return cleanQuestionText(text);
        }
      }
      current = current.parentElement;
      depth++;
    }

    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) {
      const parent = label.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(el => el !== label);
        const text = siblings.map(el => el.textContent?.trim()).filter(t => t && t.length > 5).join(' ');
        if (text.length > 10) return cleanQuestionText(text);
      }
    }

    return null;
  }

  function findMoodleQuestionText(input) {
    const que = input.closest('.que, .que-multichoice, .question, .que.single, .que.truefalse, .que.multiple');
    log('findMoodleQuestionText - que found:', !!que, que?.className);
    if (que) {
      // Try specific Moodle selectors first
      const qtext = que.querySelector('.qtext, .questiontext, .qtype_multichoice_question');
      if (qtext) {
        log('Found qtext:', qtext.textContent.substring(0, 100));
        return cleanQuestionText(qtext.textContent);
      }
      
      // For Moodle with h3 + p structure, find the p after h3 (the actual question)
      const h3 = que.querySelector('h3');
      if (h3) {
        const nextP = h3.nextElementSibling;
        if (nextP && nextP.tagName === 'P') {
          log('Found question p after h3:', nextP.textContent.substring(0, 100));
          return cleanQuestionText(nextP.textContent);
        }
        // Try all p elements in que, skip the one with "Question" heading
        const paragraphs = que.querySelectorAll('p');
        for (const p of paragraphs) {
          const text = p.textContent.trim();
          if (text && !text.match(/^Question\s+\d+/i) && text.length > 10) {
            log('Found question p:', text.substring(0, 100));
            return cleanQuestionText(text);
          }
        }
      }
      
      const header = que.querySelector('legend, h4, .que-header');
      if (header) {
        log('Found header:', header.textContent.substring(0, 100));
        return cleanQuestionText(header.textContent);
      }
      
      log('Using full que text:', que.textContent.substring(0, 100));
      return cleanQuestionText(que.textContent);
    }

    const form = input.closest('form[id*="quiz"], form[id*="attempt"]');
    if (form) {
      const fieldset = input.closest('fieldset');
      if (fieldset) {
        const legend = fieldset.querySelector('legend');
        if (legend) return cleanQuestionText(legend.textContent);
      }
    }

    return null;
  }

  function cleanQuestionText(text) {
    return text
      .replace(/Answer\s+Question\s+\d+/gi, '_____')
      .replace(/Blank\s+\d+/gi, '_____')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 1200);
  }

  function findOptionText(input) {
    // Skip Moodle "Clear my choice"
    if (input.type === 'radio' && input.value === '-1') return null;

    log('findOptionText for:', input.type, input.name, input.id);
    const moodleOption = findMoodleOptionText(input);
    if (moodleOption) {
      log('Found moodle option:', moodleOption);
      return moodleOption;
    }

    // For Moodle-like structures, don't fall back to generic container text that may include all options
    const inMoodle = input.closest('.que, .answer');
    if (inMoodle) {
      const id = input.id;
      if (id) {
        const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
        if (label) {
          const text = label.textContent.trim();
          if (text && !/^clear my choice$/i.test(text)) return text;
        }
      }
      return null;
    }

    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) return label.textContent.trim();

    const labelParent = input.closest('label');
    if (labelParent) {
      return labelParent.textContent.trim();
    }

    let parent = input.parentElement;
    while (parent && parent.children.length === 1) {
      parent = parent.parentElement;
    }
    if (parent) {
      const text = parent.textContent.replace(input.parentElement?.textContent || '', '').trim();
      if (text) return text;
    }

    const fallback = input.value || input.getAttribute('data-label') || input.getAttribute('aria-label') || `Option ${input.dataset.index || ''}`;
    log('Using fallback option:', fallback);
    return fallback;
  }

  function findMoodleOptionText(input) {
    // Skip "Clear my choice" option
    if (input.value === '-1') return null;
    const id = input.id;
    if (id) {
      const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
      if (label) {
        const answernumber = label.querySelector('.answernumber');
        let text = label.textContent.trim();
        if (answernumber) {
          // Keep label text but remove the "a. " prefix marker noise only if needed; better keep full text
          text = label.textContent.trim();
        }
        // Remove "Clear my choice" variants
        if (/^clear my choice$/i.test(text)) return null;
        if (text && text.length > 0 && text.length < 500) return text;
      }
    }

    // Fallback: look for closest option container (Moodle uses .r0, .r1, etc. or divs inside .answer)
    const optionContainer = input.closest('.r0, .r1, .r2, .r3, .r4, .r5, .r6, .r7, .r8, .r9, .option, .answer > div');
    if (optionContainer && !optionContainer.classList.contains('answer')) {
      const label = optionContainer.querySelector('label');
      if (label) {
        const text = label.textContent.trim();
        if (/^clear my choice$/i.test(text)) return null;
        if (text) return text;
      }
      // Fallback to container text minus input noise
      const clone = optionContainer.cloneNode(true);
      clone.querySelectorAll('input').forEach(el => el.remove());
      const text = clone.textContent.trim();
      if (/^clear my choice$/i.test(text)) return null;
      if (text && text.length > 1 && text.length < 500) return text;
    }

    const label = input.closest('label');
    if (label) {
      const text = label.textContent.trim();
      if (/^clear my choice$/i.test(text)) return null;
      if (text && text.length > 1) return text;
    }

    return null;
  }

  function groupByQuestion(items) {
    const groups = new Map();

    items.forEach(item => {
      const key = item.question.substring(0, 100);
      if (!groups.has(key)) {
        groups.set(key, {
          question: item.question,
          options: [],
          elements: []
        });
      }
      const group = groups.get(key);
      group.options.push(item.option);
      group.elements.push({ element: item.element, index: item.index });
    });

    return Array.from(groups.values()).filter(g => g.options.length > 1);
  }

  async function solveQuiz(targetQue = null) {
    if (isProcessing) {
      stopRequested = true;
      log('Stop requested');
      return;
    }
    isProcessing = true;
    stopRequested = false;

    try {
      showIndicator('Analyzing quiz...', 'info');

      let questions = getQuizQuestions();
      if (targetQue) {
        questions = questions.filter(q => q.elements.some(e => targetQue.contains(e.element)));
      }
      
      log('Detected questions:', questions.map(q => ({
        question: q.question.substring(0, 100),
        options: q.options,
        checkboxCount: q.elements.length
      })));

      if (questions.length === 0) {
        const allInputs = document.querySelectorAll('input[type="checkbox"], input[type="radio"]');
        log('All quiz inputs on page:', Array.from(allInputs).map(c => ({
          id: c.id,
          name: c.name,
          type: c.type,
          class: c.className,
          parent: c.parentElement?.className,
          closestQue: c.closest('.que, .question, .que.single, .que.truefalse, .que.multiple')?.className
        })));
        showIndicator('No quiz checkboxes/radios found. Check console (F12) for details.', 'warning');
        return;
      }

      showIndicator(`Found ${questions.length} question(s). Asking AI...`, 'info');

      log('Sending SOLVE_QUIZ message...');
      let response;
      try {
        response = await chrome.runtime.sendMessage({
          type: 'SOLVE_QUIZ',
          questions: questions.map(q => ({
            question: q.question,
            options: q.options,
            type: q.type || (q.elements?.[0]?.element?.type === 'radio' ? 'radio' : 'checkbox'),
            allowMultiple: (q.elements || []).length > 0 && (q.elements || []).every(e => e.element.type === 'checkbox'),
            blankCount: (q.type === 'text' || q.type === 'select') ? q.elements.length : undefined,
            selectOptions: q.type === 'select' ? Array.from(q.elements[0].element.options).map(o => ({ value: o.value, text: o.textContent.trim() })) : undefined
          }))
        });
        log('AI response received:', response);
      } catch (err) {
        log('Message send error:', err);
        showIndicator(`Message error: ${err.message}`, 'error');
        return;
      }

      if (response?.error) {
        showIndicator(`Error: ${response.error}`, 'error');
        return;
      }

      const answers = response.answers;
      log('Parsed answers:', answers);
      if (!answers || !Array.isArray(answers) || answers.length < questions.length) {
        // pad missing with nulls
        while (Array.isArray(answers) && answers.length < questions.length) answers.push(null);
        if (!Array.isArray(answers)) return;
      }

      const settings = await chrome.storage.sync.get(['solveDelaySec']);
      const delaySec = Math.min(360, Math.max(0, Number.isFinite(settings.solveDelaySec) ? settings.solveDelaySec : 15));
      log('Solve delay (sec):', delaySec);

      const getDelayMs = (base) => {
        if (!base || base <= 0) return 0;
        if (base <= 3) return (base + Math.floor(Math.random() * 4)) * 1000; // +0..+3
        const offset = Math.floor(Math.random() * 7) - 3; // -3..+3
        const actual = Math.max(0, base + offset);
        return actual * 1000;
      };

      let filled = 0;
      for (let i = 0; i < questions.length; i++) {
        if (stopRequested) break;
        const q = questions[i];
        const answer = answers[i];
        log(`Question ${i}: answer=`, answer, 'elements=', q.elements.length);

        if (delaySec > 0 && i > 0) {
          const waitMs = getDelayMs(delaySec);
          showIndicator(`Waiting ${Math.round(waitMs/1000)}s before question ${i + 1}/${questions.length}...`, 'info');
          const start = Date.now();
          while (Date.now() - start < waitMs) {
            if (stopRequested) break;
            await sleep(200);
          }
          if (stopRequested) break;
        }

        if (answer !== undefined && answer !== null) {
          // Text/select completion
          if (q.type === 'text' || q.type === 'select') {
            const values = Array.isArray(answer) ? answer : [answer];
            for (let j = 0; j < q.elements.length && j < values.length; j++) {
              const el = q.elements[j].element;
              const val = values[j];
              if (val === undefined || val === null) continue;
              if (q.type === 'select') {
                const v = String(val);
                const opt = Array.from(el.options).find(o => o.value === v || o.textContent.trim() === v || o.textContent.trim().toLowerCase() === v.toLowerCase());
                if (opt) el.value = opt.value; else el.value = v;
              } else {
                el.focus();
                el.value = String(val);
              }
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
              el.dispatchEvent(new Event('blur', { bubbles: true }));
              filled++;
            }
          } else {
            const indices = Array.isArray(answer) ? answer : [answer];
            for (const idx of indices) {
              log(`Trying to fill index ${idx} for question ${i}`);
              if (q.elements[idx]) {
                const el = q.elements[idx].element;
                if (el.type === 'radio') {
                  el.click();
                  el.checked = true;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  filled++;
                  log(`Selected radio ${idx} for question ${i}`);
                } else if (!el.checked) {
                  el.click();
                  el.checked = true;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  filled++;
                  log(`Checked box ${idx} for question ${i}`);
                }
              } else {
                log(`No element at index ${idx} for question ${i} (has ${q.elements.length} elements)`);
              }
            }
          }
        }

        if (delaySec > 0) {
          showIndicator(`Answered ${i + 1}/${questions.length}`, 'info');
        }
      }

      showIndicator(`Filled ${filled} answer(s)`, 'success');

    } catch (err) {
      log('Quiz solver error:', err);
      showIndicator(`Error: ${err.message}`, 'error');
    } finally {
      isProcessing = false;
    }
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function showIndicator(message, type) {
    // Feedback hidden by user preference
    return;
  }

  const keyState = { Control: false, Meta: false, Shift: false, Alt: false };

  function handleKeydown(e) {
    if (e.key === 'Control') keyState.Control = true;
    if (e.key === 'Meta') keyState.Meta = true;
    if (e.key === 'Shift') keyState.Shift = true;
    if (e.key === 'Alt') keyState.Alt = true;

    const isAlt = e.altKey || keyState.Alt;
    const isShift = e.shiftKey || keyState.Shift;
    const key = (e.key || '').toLowerCase();
    const code = e.code || '';
    if (isAlt && isShift && (key === 'q' || code === 'KeyQ')) {
      log('Shortcut triggered!');
      e.preventDefault();
      e.stopPropagation();
      solveQuiz();
    }
  }

  function handleKeyup(e) {
    if (e.key === 'Control') keyState.Control = false;
    if (e.key === 'Meta') keyState.Meta = false;
    if (e.key === 'Shift') keyState.Shift = false;
    if (e.key === 'Alt') keyState.Alt = false;
  }

  function handleQuestionClick(e) {
    const target = e.target;
    if (!target || !target.closest) return;
    const qtext = target.closest('.qtext, .questiontext, .formulation .qtext, .que h3, .que .content .qtext');
    if (!qtext) return;
    const que = qtext.closest('.que, .question, [class*="que"]');
    if (!que) return;
    e.preventDefault();
    e.stopPropagation();
    solveQuiz(que);
  }

  document.addEventListener('click', handleQuestionClick, true);
  document.addEventListener('keydown', handleKeydown, true);
  document.addEventListener('keyup', handleKeyup, true);
  window.addEventListener('keydown', handleKeydown, true);
  window.addEventListener('keyup', handleKeyup, true);

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'PING') {
      sendResponse({ pong: true });
    }
    if (message.type === 'TRIGGER_SOLVE') {
      solveQuiz();
      sendResponse({ success: true });
    }
    if (message.type === 'STOP_SOLVE') {
      stopRequested = true;
      sendResponse({ success: true });
    }
  });

  // loaded
})();