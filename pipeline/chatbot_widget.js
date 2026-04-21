(function () {
  const PRIMARY = '#C9A84C';
  const BG = '#0D0D12';
  const TEXT = '#FAF8F5';
  const HEADING_FONT = '"Plus Jakarta Sans", sans-serif';
  const BODY_FONT = '"DM Sans", sans-serif';
  const CLIENT_NAME = 'The Management Factor';
  const GREETING = "Hi — I'm the TMF assistant. What business challenge are you working through?";
  const API_KEY = typeof VITE_ANTHROPIC_API_KEY !== 'undefined' ? VITE_ANTHROPIC_API_KEY : '';

  const FAQS = [
    { keywords: ['what', 'services', 'offer', 'do'], answer: 'TMF focuses on three core areas: Revenue Growth Enhancement, New Product Innovation & Investment, and Contract Sales & Marketing Strategy Development.' },
    { keywords: ['how long', 'years', 'experience', 'history'], answer: 'The Management Factor has been driving business transformation for 24 years — investing in groundbreaking ideas and championing opportunities for meaningful social change.' },
    { keywords: ['start', 'begin', 'consultation', 'get started'], answer: 'Fill out the consultation form on this page and we\'ll reach out to schedule a call at your convenience.' },
    { keywords: ['company', 'work with', 'clients', 'who'], answer: 'We work with mid-size companies and growth-stage businesses across industries looking to scale revenue or sharpen their go-to-market strategy.' },
    { keywords: ['revenue', 'growth', 'increase', 'sales'], answer: 'Revenue Growth Enhancement is one of TMF\'s core disciplines — we identify the levers specific to your business model and build execution plans around them.' },
    { keywords: ['product', 'innovation', 'invest', 'idea'], answer: 'TMF actively invests in and helps develop new product ideas — from concept validation through to commercialization strategy.' },
    { keywords: ['marketing', 'strategy', 'contract'], answer: 'We develop contract sales and marketing strategies tailored to your target market, competitive landscape, and growth goals.' },
    { keywords: ['__fallback__'], answer: "That's a great question — our team would be better placed to answer that directly. Use the consultation form and we'll be in touch shortly." }
  ];

  const SYSTEM_PROMPT = `You are the AI assistant for The Management Factor (TMF), a 24-year-old B2B consulting firm specializing in Revenue Growth Enhancement, New Product Innovation & Investment, and Contract Sales & Marketing Strategy. Your tone is authoritative, precise, and substantive — never salesy. Answer questions about TMF's services concisely. For anything complex, direct users to request a consultation via the form on the page. Never invent specific case studies, client names, or revenue figures. Keep responses under 3 sentences.`;

  let conversationHistory = [];
  let fallbackCount = 0;
  let panelOpen = false;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function findAnswer(text) {
    const lower = text.toLowerCase();
    for (const faq of FAQS) {
      if (faq.keywords[0] === '__fallback__') continue;
      if (faq.keywords.some(k => lower.includes(k))) return faq.answer;
    }
    return null;
  }

  function getFallback() {
    return FAQS.find(f => f.keywords[0] === '__fallback__').answer;
  }

  const style = document.createElement('style');
  style.textContent = `
    #tmf-launcher {
      position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 9998;
      width: 60px; height: 60px; border-radius: 50%;
      background: ${PRIMARY}; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(201,168,76,0.35), 0 8px 32px rgba(0,0,0,0.3);
      transition: transform 0.2s cubic-bezier(0.25,0.46,0.45,0.94);
    }
    #tmf-launcher:hover { transform: scale(1.08); }
    #tmf-launcher:active { transform: scale(0.96); }
    #tmf-launcher:focus-visible { outline: 2px solid ${PRIMARY}; outline-offset: 3px; }

    #tmf-panel {
      position: fixed; bottom: 5.5rem; right: 1.5rem; z-index: 9999;
      width: min(360px, calc(100vw - 2rem));
      max-height: min(520px, calc(100dvh - 6rem));
      background: ${BG}; border-radius: 1.5rem;
      border: 1px solid rgba(201,168,76,0.2);
      box-shadow: 0 24px 48px rgba(0,0,0,0.5), 0 8px 16px rgba(0,0,0,0.3);
      display: flex; flex-direction: column; overflow: hidden;
      transform: translateY(20px) scale(0.97); opacity: 0; pointer-events: none;
      transition: transform 0.28s cubic-bezier(0.34,1.56,0.64,1), opacity 0.28s ease;
      font-family: ${BODY_FONT};
    }
    #tmf-panel.open {
      transform: translateY(0) scale(1); opacity: 1; pointer-events: all;
    }
    @media (prefers-reduced-motion: reduce) {
      #tmf-panel { transition: none; }
      #tmf-launcher { transition: none; }
    }
    @media (max-width: 640px) {
      #tmf-panel {
        bottom: 0; left: 0; right: 0; width: 100%;
        border-radius: 1.5rem 1.5rem 0 0;
        max-height: 75dvh;
      }
      #tmf-launcher { bottom: 1rem; right: 1rem; }
    }
    #tmf-header {
      background: linear-gradient(135deg, #1a1710 0%, #2a2418 100%);
      border-bottom: 1px solid rgba(201,168,76,0.2);
      padding: 1rem 1.25rem;
      display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;
    }
    #tmf-header-left { display: flex; align-items: center; gap: 0.75rem; }
    #tmf-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: ${PRIMARY}; display: flex; align-items: center; justify-content: center;
      font-family: ${HEADING_FONT}; font-weight: 700; font-size: 0.75rem;
      color: ${BG}; flex-shrink: 0; letter-spacing: 0.02em;
    }
    #tmf-client-name {
      color: ${TEXT}; font-family: ${HEADING_FONT}; font-weight: 600;
      font-size: 0.875rem; letter-spacing: -0.01em;
    }
    #tmf-close {
      background: none; border: none; color: rgba(250,248,245,0.5);
      cursor: pointer; font-size: 1.25rem; line-height: 1; padding: 0.25rem;
      transition: color 0.15s; display: flex; align-items: center; justify-content: center;
      min-width: 44px; min-height: 44px; border-radius: 0.5rem;
    }
    #tmf-close:hover { color: ${TEXT}; }
    #tmf-close:focus-visible { outline: 2px solid ${PRIMARY}; outline-offset: 2px; }
    #tmf-messages {
      flex: 1; overflow-y: auto; padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem;
      scrollbar-width: thin; scrollbar-color: rgba(201,168,76,0.3) transparent;
    }
    .tmf-msg { max-width: 85%; word-break: break-word; }
    .tmf-msg.bot {
      align-self: flex-start;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);
      color: ${TEXT}; border-radius: 0 1rem 1rem 1rem;
      padding: 0.625rem 0.875rem; font-size: 0.875rem; line-height: 1.5;
    }
    .tmf-msg.user {
      align-self: flex-end;
      background: ${PRIMARY}; color: ${BG};
      border-radius: 1rem 1rem 0 1rem;
      padding: 0.625rem 0.875rem; font-size: 0.875rem; line-height: 1.5; font-weight: 500;
    }
    .tmf-typing {
      align-self: flex-start; display: flex; gap: 0.3rem; align-items: center; padding: 0.75rem 1rem;
      background: rgba(255,255,255,0.06); border-radius: 0 1rem 1rem 1rem;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .tmf-typing span {
      width: 6px; height: 6px; border-radius: 50%; background: ${PRIMARY};
      animation: tmfBounce 1.2s infinite ease-in-out;
    }
    .tmf-typing span:nth-child(2) { animation-delay: 0.2s; }
    .tmf-typing span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes tmfBounce {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
      30% { transform: translateY(-5px); opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tmf-typing span { animation: none; opacity: 1; }
    }
    #tmf-input-area {
      padding: 0.875rem 1rem; border-top: 1px solid rgba(201,168,76,0.15);
      display: flex; gap: 0.5rem; align-items: flex-end; flex-shrink: 0;
      background: rgba(255,255,255,0.02);
    }
    #tmf-input {
      flex: 1; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 0.75rem; color: ${TEXT}; font-family: ${BODY_FONT};
      font-size: 0.875rem; padding: 0.625rem 0.875rem; resize: none; outline: none;
      min-height: 44px; max-height: 120px;
      transition: border-color 0.15s;
    }
    #tmf-input:focus { border-color: rgba(201,168,76,0.5); }
    #tmf-input::placeholder { color: rgba(250,248,245,0.35); }
    #tmf-send {
      width: 44px; height: 44px; border-radius: 0.75rem;
      background: ${PRIMARY}; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      transition: transform 0.15s;
    }
    #tmf-send:hover { transform: scale(1.05); }
    #tmf-send:active { transform: scale(0.96); }
    #tmf-send:focus-visible { outline: 2px solid ${PRIMARY}; outline-offset: 2px; }
  `;
  document.head.appendChild(style);

  const launcher = document.createElement('button');
  launcher.id = 'tmf-launcher';
  launcher.setAttribute('aria-label', 'Open chat');
  launcher.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${BG}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;

  const panel = document.createElement('div');
  panel.id = 'tmf-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat with The Management Factor');
  panel.innerHTML = `
    <div id="tmf-header">
      <div id="tmf-header-left">
        <div id="tmf-avatar">TMF</div>
        <div id="tmf-client-name">${CLIENT_NAME}</div>
      </div>
      <button id="tmf-close" aria-label="Close chat">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
    <div id="tmf-messages"></div>
    <div id="tmf-input-area">
      <textarea id="tmf-input" placeholder="Type a message..." aria-label="Chat message input" rows="1"></textarea>
      <button id="tmf-send" aria-label="Send message">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${BG}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
      </button>
    </div>
  `;

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  const messagesEl = panel.querySelector('#tmf-messages');
  const inputEl = panel.querySelector('#tmf-input');
  const sendEl = panel.querySelector('#tmf-send');
  const closeEl = panel.querySelector('#tmf-close');

  function addMessage(text, role) {
    const el = document.createElement('div');
    el.className = `tmf-msg ${role}`;
    el.textContent = text;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
  }

  function showTyping() {
    const el = document.createElement('div');
    el.className = 'tmf-typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
  }

  async function sendMessage(text) {
    if (!text.trim()) return;
    addMessage(text, 'user');
    inputEl.value = '';
    inputEl.style.height = 'auto';
    conversationHistory.push({ role: 'user', content: text });

    const typing = showTyping();

    let answer = null;

    if (API_KEY) {
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: 'claude-3-5-haiku-20241022',
            max_tokens: 256,
            system: SYSTEM_PROMPT,
            messages: conversationHistory
          })
        });
        if (res.ok) {
          const data = await res.json();
          answer = data.content[0].text;
          conversationHistory.push({ role: 'assistant', content: answer });
        }
      } catch (_) {}
    }

    if (!answer) {
      answer = findAnswer(text);
      if (!answer) {
        fallbackCount++;
        answer = getFallback();
      }
      conversationHistory.push({ role: 'assistant', content: answer });
    }

    typing.remove();
    addMessage(answer, 'bot');
  }

  function openPanel() {
    panelOpen = true;
    panel.classList.add('open');
    launcher.setAttribute('aria-expanded', 'true');
    setTimeout(() => inputEl.focus(), 300);
    if (messagesEl.children.length === 0) {
      setTimeout(() => addMessage(GREETING, 'bot'), 400);
    }
    trapFocus(panel);
  }

  function closePanel() {
    panelOpen = false;
    panel.classList.remove('open');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
    releaseFocus();
  }

  let focusTrap = null;
  function trapFocus(el) {
    focusTrap = (e) => {
      if (e.key !== 'Tab') return;
      const focusable = el.querySelectorAll('button, textarea, [tabindex]:not([tabindex="-1"])');
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', focusTrap);
  }
  function releaseFocus() {
    if (focusTrap) { document.removeEventListener('keydown', focusTrap); focusTrap = null; }
  }

  launcher.addEventListener('click', () => panelOpen ? closePanel() : openPanel());
  closeEl.addEventListener('click', closePanel);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelOpen) closePanel();
  });

  sendEl.addEventListener('click', () => sendMessage(inputEl.value));
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputEl.value); }
  });
  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
  });
})();
