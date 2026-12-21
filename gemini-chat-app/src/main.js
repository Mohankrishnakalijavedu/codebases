import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const h = React.createElement;
const MODEL_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const suggestions = [
  { icon: '✦', title: 'Explain a topic', prompt: 'Explain a complex topic in simple terms.' },
  { icon: '⌘', title: 'Write some code', prompt: 'Help me write a small JavaScript function and explain how it works.' },
  { icon: '↗', title: 'Plan something', prompt: 'Help me make a practical plan for learning a new skill.' },
  { icon: '☷', title: 'Brainstorm ideas', prompt: 'Give me five creative ideas for a weekend project.' },
];

function Icon({ name, size = 18 }) {
  const paths = {
    plus: h('path', { d: 'M12 5v14M5 12h14' }),
    send: h('path', { d: 'm5 12 14-7-7 14-2-5-5-2Z' }),
    chevron: h('path', { d: 'm9 18 6-6-6-6' }),
    settings: h(React.Fragment, null, h('circle', { cx: '12', cy: '12', r: '3' }), h('path', { d: 'm19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z', transform: 'translate(-1 -1) scale(.96)' })),
    close: h('path', { d: 'm6 6 12 12M18 6 6 18' }),
    spark: h(React.Fragment, null, h('path', { d: 'm12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z' }), h('path', { d: 'm19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z' })),
  };
  return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, paths[name]);
}

function App() {
  const [apiKey, setApiKey] = useState('');
  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  function openSettings() {
    setKeyDraft(apiKey);
    setError('');
    setSettingsOpen(true);
  }

  function connectKey(event) {
    event.preventDefault();
    const nextKey = keyDraft.trim();
    if (!nextKey) return;
    setApiKey(nextKey);
    setKeyDraft('');
    setSettingsOpen(false);
    setError('');
  }

  function startNewChat() {
    setMessages([]);
    setDraft('');
    setError('');
    inputRef.current?.focus();
  }

  async function sendMessage(event) {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || loading) return;
    if (!apiKey) {
      setError('Add your Gemini API key to start chatting.');
      openSettings();
      return;
    }

    const userMessage = { id: crypto.randomUUID(), role: 'user', text: prompt };
    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setDraft('');
    setError('');
    setLoading(true);

    try {
      const response = await fetch(MODEL_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: conversation.map(({ role, text }) => ({
            role: role === 'assistant' ? 'model' : 'user',
            parts: [{ text }],
          })),
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error?.message || `Gemini returned an error (${response.status}).`);
      }
      const answer = result.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
      if (!answer) throw new Error('Gemini returned an empty response. Please try again.');
      setMessages([...conversation, { id: crypto.randomUUID(), role: 'assistant', text: answer }]);
    } catch (requestError) {
      setMessages(messages);
      setDraft(prompt);
      setError(requestError instanceof Error ? requestError.message : 'The request failed. Please try again.');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return h('div', { className: 'app-shell' },
    h('aside', { className: 'sidebar' },
      h('a', { className: 'brand', href: './', 'aria-label': 'Gemini Desk home' },
        h('span', { className: 'brand-mark' }, h(Icon, { name: 'spark', size: 21 })),
        h('span', null, 'Gemini', h('strong', null, 'Desk')),
      ),
      h('button', { className: 'new-chat-button', type: 'button', onClick: startNewChat }, h(Icon, { name: 'plus' }), 'New chat'),
      h('div', { className: 'sidebar-section-label' }, 'WORKSPACE'),
      h('button', { className: 'history-item active', type: 'button', onClick: startNewChat },
        h('span', { className: 'history-dot' }),
        h('span', null, messages.length ? 'Current conversation' : 'Start a conversation'),
      ),
      h('div', { className: 'sidebar-spacer' }),
      h('div', { className: 'sidebar-note' },
        h('span', { className: 'avatar' }, 'G'),
        h('div', null, h('strong', null, 'Gemini API'), h('span', null, apiKey ? 'Key connected for this tab' : 'Connect your API key')),
      ),
    ),
    h('main', { className: 'main-panel' },
      h('header', { className: 'topbar' },
        h('div', { className: 'model-badge' }, h('span', { className: 'online-dot' }), 'Gemini 2.5 Flash', h('span', { className: 'model-label' }, 'Google AI')),
        h('button', { className: 'settings-button', type: 'button', onClick: openSettings }, h(Icon, { name: 'settings', size: 17 }), apiKey ? 'API key connected' : 'Add API key'),
      ),
      h('section', { className: `conversation ${messages.length ? 'has-messages' : ''}`, 'aria-label': 'Conversation' },
        messages.length === 0
          ? h('div', { className: 'welcome' },
              h('div', { className: 'welcome-icon' }, h(Icon, { name: 'spark', size: 25 })),
              h('p', { className: 'eyebrow' }, 'YOUR AI WORKSPACE'),
              h('h1', null, 'What can I help you', h('span', null, 'think through?')),
              h('p', { className: 'welcome-copy' }, 'Ask a question, explore an idea, or get a first draft. Your conversation stays in this browser tab.'),
              h('div', { className: 'suggestions' }, suggestions.map((item) => h('button', {
                className: 'suggestion-card', type: 'button', key: item.title,
                onClick: () => { setDraft(item.prompt); inputRef.current?.focus(); },
              }, h('span', { className: 'suggestion-icon' }, item.icon), h('span', null, h('strong', null, item.title), h('small', null, item.prompt)), h(Icon, { name: 'chevron', size: 16 })))),
            )
          : h('div', { className: 'message-list' }, messages.map((message) => h('article', { className: `message ${message.role}`, key: message.id },
              h('div', { className: 'message-avatar' }, message.role === 'assistant' ? h(Icon, { name: 'spark', size: 16 }) : 'Y'),
              h('div', { className: 'message-content' }, h('div', { className: 'message-author' }, message.role === 'assistant' ? 'Gemini' : 'You'), h('p', null, message.text)),
            ))),
        loading && h('div', { className: 'message assistant' }, h('div', { className: 'message-avatar' }, h(Icon, { name: 'spark', size: 16 })), h('div', { className: 'message-content' }, h('div', { className: 'message-author' }, 'Gemini'), h('div', { className: 'typing-indicator', 'aria-label': 'Gemini is thinking' }, h('i'), h('i'), h('i')))),
        error && h('p', { className: 'error-message', role: 'alert' }, error),
        h('div', { ref: bottomRef }),
      ),
      h('div', { className: 'composer-area' },
        h('form', { className: 'composer', onSubmit: sendMessage },
          h('textarea', {
            ref: inputRef, value: draft, rows: 1, maxLength: 8000,
            placeholder: 'Message Gemini...', 'aria-label': 'Message Gemini',
            onChange: (event) => setDraft(event.target.value), onKeyDown: handleComposerKeyDown,
          }),
          h('div', { className: 'composer-controls' },
            h('span', { className: 'composer-hint' }, 'Enter to send · Shift + Enter for a new line'),
            h('button', { className: 'send-button', type: 'submit', disabled: !draft.trim() || loading, 'aria-label': 'Send message' }, h(Icon, { name: 'send', size: 18 })),
          ),
        ),
        h('p', { className: 'disclaimer' }, 'AI can make mistakes. Check important information. Your API key and chat are kept in this tab only.'),
      ),
    ),
    settingsOpen && h('div', { className: 'modal-backdrop', onMouseDown: (event) => { if (event.target === event.currentTarget) setSettingsOpen(false); } },
      h('section', { className: 'key-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'key-title' },
        h('button', { className: 'close-button', type: 'button', onClick: () => setSettingsOpen(false), 'aria-label': 'Close settings' }, h(Icon, { name: 'close' })),
        h('div', { className: 'dialog-icon' }, h(Icon, { name: 'spark', size: 22 })),
        h('p', { className: 'eyebrow' }, 'CONNECT GOOGLE AI'),
        h('h2', { id: 'key-title' }, 'Add your Gemini API key'),
        h('p', { className: 'dialog-copy' }, 'Create a key in Google AI Studio and paste it here. It is held in memory for this tab and is never saved in this project.'),
        h('form', { onSubmit: connectKey },
          h('label', { className: 'field-label', htmlFor: 'api-key' }, 'API key'),
          h('div', { className: 'key-input-wrap' },
            h('input', { id: 'api-key', type: showKey ? 'text' : 'password', value: keyDraft, onChange: (event) => setKeyDraft(event.target.value), placeholder: 'Paste your API key', autoComplete: 'off', autoFocus: true }),
            h('button', { className: 'reveal-button', type: 'button', onClick: () => setShowKey(!showKey) }, showKey ? 'Hide' : 'Show'),
          ),
          h('p', { className: 'key-help' }, 'Need a key? ', h('a', { href: 'https://aistudio.google.com/app/apikey', target: '_blank', rel: 'noreferrer' }, 'Get one from Google AI Studio', h(Icon, { name: 'chevron', size: 13 }))),
          h('button', { className: 'connect-button', type: 'submit', disabled: !keyDraft.trim() }, apiKey ? 'Update key' : 'Connect key'),
        ),
        h('p', { className: 'privacy-note' }, 'Your prompts are sent to Google Gemini to generate replies. Check your Google AI Studio account for current free-tier limits.'),
      ),
    ),
  );
}

createRoot(document.getElementById('root')).render(h(App));
