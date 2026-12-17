(function () {
  'use strict';

  var ICONS = {
    youtube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10.5 9.2l4.5 2.8-4.5 2.8z" fill="currentColor" stroke="none"/></svg>',
    cv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    design: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13.5l9 5 9-5"/></svg>',
    translation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h7M7.5 5v2c0 3.2-1.6 5.3-3.5 6.4"/><path d="M5.6 10.6c1.1 2 2.9 3.4 5.4 4.3"/><path d="M13 20l4-9 4 9"/><path d="M14.6 17h4.8"/></svg>',
    social: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.7l7.2-4.3M8.4 13.3l7.2 4.3"/></svg>'
  };

  var lib = window.LIBRARY || [];
  var state = {};
  var current = { section: null, prompt: null };

  var el = {
    sections: document.getElementById('sections'),
    prompts: document.getElementById('prompts'),
    title: document.getElementById('promptTitle'),
    hint: document.getElementById('promptHint'),
    fields: document.getElementById('fields'),
    preview: document.getElementById('previewText'),
    previewLen: document.getElementById('previewLen'),
    copyBtn: document.getElementById('copyBtn'),
    resetBtn: document.getElementById('resetBtn'),
    toast: document.getElementById('toast'),
    counter: document.getElementById('counter')
  };

  function findSection(id) {
    for (var i = 0; i < lib.length; i++) if (lib[i].id === id) return lib[i];
    return null;
  }

  function findPrompt(section, id) {
    if (!section) return null;
    for (var i = 0; i < section.prompts.length; i++) if (section.prompts[i].id === id) return section.prompts[i];
    return null;
  }

  function defaultsOf(prompt) {
    var out = {};
    prompt.fields.forEach(function (f) {
      if (typeof f.value === 'string') out[f.key] = f.value;
      else if (f.type === 'select' && f.options && f.options.length) out[f.key] = f.options[0];
      else out[f.key] = '';
    });
    return out;
  }

  function valuesOf(section, prompt) {
    var key = section.id + '/' + prompt.id;
    if (!state[key]) state[key] = defaultsOf(prompt);
    return state[key];
  }

  function isLong(field) {
    return field.type === 'textarea' || (field.value || '').length > 44;
  }

  function buildText(section, prompt) {
    var vals = valuesOf(section, prompt);
    var filled = {};
    prompt.fields.forEach(function (f) {
      var val = vals[f.key];
      val = (val === undefined || val === null) ? '' : String(val).trim();
      filled[f.key] = val || '[' + f.label + ']';
    });
    try {
      return prompt.build(filled);
    } catch (e) {
      return 'حصل خطأ في بناء البرومبت.';
    }
  }

  function refreshPreview() {
    var text = buildText(current.section, current.prompt);
    el.preview.textContent = text;
    el.previewLen.textContent = text.length + ' حرف';
  }

  function renderSections() {
    el.sections.innerHTML = '';
    lib.forEach(function (sec) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sec-btn';
      btn.setAttribute('role', 'tab');
      btn.dataset.section = sec.id;
      btn.setAttribute('aria-selected', sec.id === current.section.id ? 'true' : 'false');
      btn.innerHTML =
        '<span class="sec-icon" aria-hidden="true">' + (ICONS[sec.id] || ICONS.cv) + '</span>' +
        '<span class="sec-name">' + sec.name + '</span>' +
        '<span class="sec-count">' + sec.prompts.length + '</span>';
      btn.addEventListener('click', function () {
        selectSection(sec.id);
      });
      el.sections.appendChild(btn);
    });
  }

  function renderPrompts() {
    el.prompts.innerHTML = '';
    current.section.prompts.forEach(function (p) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.setAttribute('role', 'tab');
      chip.dataset.prompt = p.id;
      chip.setAttribute('aria-selected', p.id === current.prompt.id ? 'true' : 'false');
      chip.textContent = p.title;
      chip.addEventListener('click', function () {
        selectPrompt(p.id);
      });
      el.prompts.appendChild(chip);
    });
  }

  function renderFields() {
    var prompt = current.prompt;
    var vals = valuesOf(current.section, prompt);
    el.fields.innerHTML = '';

    prompt.fields.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'field';

      var label = document.createElement('label');
      label.setAttribute('for', 'f-' + f.key);
      label.textContent = f.label;
      wrap.appendChild(label);

      var input;
      if (f.type === 'select') {
        input = document.createElement('select');
        (f.options || []).forEach(function (opt) {
          var o = document.createElement('option');
          o.value = opt;
          o.textContent = opt;
          if (opt === vals[f.key]) o.selected = true;
          input.appendChild(o);
        });
      } else if (isLong(f)) {
        input = document.createElement('textarea');
        input.rows = 2;
        input.value = vals[f.key] || '';
        input.placeholder = f.label;
      } else {
        input = document.createElement('input');
        input.type = 'text';
        input.value = vals[f.key] || '';
        input.placeholder = f.label;
      }

      input.id = 'f-' + f.key;
      input.dataset.key = f.key;
      input.addEventListener('input', function () {
        vals[f.key] = input.value;
        refreshPreview();
      });
      input.addEventListener('change', function () {
        vals[f.key] = input.value;
        refreshPreview();
      });

      wrap.appendChild(input);
      el.fields.appendChild(wrap);
    });
  }

  function renderPanel() {
    el.title.textContent = current.prompt.title;
    el.hint.textContent = current.prompt.hint;
    renderFields();
    refreshPreview();
  }

  function setHash() {
    var h = '#' + current.section.id + '/' + current.prompt.id;
    if (location.hash !== h) {
      history.replaceState(null, '', h);
    }
  }

  function selectSection(id) {
    var sec = findSection(id);
    if (!sec) return;
    current.section = sec;
    current.prompt = sec.prompts[0];
    renderSections();
    renderPrompts();
    renderPanel();
    setHash();
    var secBtn = el.sections.querySelector('[data-section="' + sec.id + '"]');
    if (secBtn && secBtn.scrollIntoView) secBtn.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function selectPrompt(id) {
    var p = findPrompt(current.section, id);
    if (!p) return;
    current.prompt = p;
    renderPrompts();
    renderPanel();
    setHash();
    var chip = el.prompts.querySelector('[data-prompt="' + p.id + '"]');
    if (chip && chip.scrollIntoView) chip.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (window.innerWidth <= 860) {
      var panel = document.querySelector('.panel');
      if (panel && panel.getBoundingClientRect().top < 0) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () {
      el.toast.classList.remove('show');
    }, 1800);
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyPrompt() {
    var text = el.preview.textContent;
    var done = function (ok) {
      if (!ok) {
        showToast('مقدرتش أنسخ، حدد النص وانسخه بإيدك');
        return;
      }
      el.copyBtn.classList.add('is-done');
      el.copyBtn.querySelector('.copy-label').textContent = 'اتنسخ ✓';
      showToast('اتنسخ ✓');
      window.setTimeout(function () {
        el.copyBtn.classList.remove('is-done');
        el.copyBtn.querySelector('.copy-label').textContent = 'انسخ البرومبت';
      }, 1800);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, function () {
        done(legacyCopy(text));
      });
    } else {
      done(legacyCopy(text));
    }
  }

  function resetFields() {
    var key = current.section.id + '/' + current.prompt.id;
    state[key] = defaultsOf(current.prompt);
    renderFields();
    refreshPreview();
    showToast('الحقول رجعت لأصلها');
  }

  function parseHash() {
    var raw = (location.hash || '').replace(/^#/, '');
    var parts = raw.split('/');
    var sec = findSection(parts[0]);
    if (!sec) return false;
    var p = findPrompt(sec, parts[1]) || sec.prompts[0];
    current.section = sec;
    current.prompt = p;
    return true;
  }

  function init() {
    if (!lib.length) return;

    var total = lib.reduce(function (n, s) { return n + s.prompts.length; }, 0);
    el.counter.innerHTML = '<b>' + total + '</b> برومبت في <b>' + lib.length + '</b> أقسام';

    if (!parseHash()) {
      current.section = lib[0];
      current.prompt = lib[0].prompts[0];
    }

    renderSections();
    renderPrompts();
    renderPanel();
    setHash();

    var activeChip = el.prompts.querySelector('.chip[aria-selected="true"]');
    if (activeChip && activeChip.scrollIntoView) activeChip.scrollIntoView({ block: 'nearest', inline: 'center' });

    el.copyBtn.addEventListener('click', copyPrompt);
    el.resetBtn.addEventListener('click', resetFields);

    window.addEventListener('hashchange', function () {
      if (parseHash()) {
        renderSections();
        renderPrompts();
        renderPanel();
      }
    });
  }

  init();
})();
