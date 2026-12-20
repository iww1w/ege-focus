const PythonLab = (() => {
  const starter = `# Сколько чисел от 1 до 100 делятся на 7?
count = 0
for n in range(1, 101):
    if n % 7 == 0:
        count += 1

print(count)`;
  // Complete the placeholders in the lesson templates for the runnable examples.
  const examples = {
    i2: s => s.replace('Python:\n', ''),
    i5: s => s.replace('# преобразования по условию', 's += "0"').replace('порог', '25'),
    i8: s => s.replace('условие', 'w[0] == "А"'),
    i12: () => 's = "1" * 10\nwhile "111" in s:\n    s = s.replace("111", "2", 1)\nprint(s)',
    i13: s => s.replace('Число адресов', '# Число адресов'),
    i14: s => s + '\n\nprint(convert(2**8 + 2**5 + 1, 2))',
    i15: s => s.replace('условие', '(x < 7 or x <= A)').replace('1, 1000))', '1, 21))').replace('Проверь', '# Проверь'),
    i16: s => s,
    i17: s => s.replace('a = [int(x) for x in open("17.txt")]', 'a = [4, 7, 10, 6, 9]').replace('условие', '(x + y) % 2 == 0'),
    i19: s => s + '\nprint(min(s for s in range(1, 20) if f(s, 1)))',
    i20: s => s + '\nprint(min(s for s in range(1, 20) if not f(s, 1) and f(s, 3)))',
    i21: s => s + '\nprint([s for s in range(1, 20) if f(s, 2)])',
    i23: s => s,
    i24: s => s.replace('open("24.txt").read().strip()', '"ABAAAABBAAA"'),
    i25: s => s + '\n\nprint(divisors(36))',
    i26: s => s.replace('a = sorted([int(x) for x in open("26.txt")])', 'limit = 15\na = sorted([8, 3, 5, 2, 7])')
  };
  const drafts = new Map();
  let selected = 'main', expanded = '', dispose, loading;
  const hasExample = id => Object.hasOwn(examples, id);
  const unmount = () => { dispose?.(); dispose = null; };
  function loadEditor() {
    if (!loading) loading = (async () => {
      for (const name of ['lib/codemirror','mode/python/python','addon/edit/closebrackets','addon/edit/matchbrackets']) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.onload = resolve;
          script.onerror = reject;
          script.src = 'cm/' + name + '.js';
          document.head.append(script);
        });
      }
    })();
    return loading;
  }
  function page() {
    main.innerHTML = head('Python', 'Пиши и запускай код прямо в браузере.') +
      '<div id="python-lab"></div>';
    mount($('#python-lab'), selected);
  }
  function practice(task) {
    const host = $('#task-python');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn soft py-toggle';
    const panel = document.createElement('div');
    panel.id = 'python-lab';
    toggle.setAttribute('aria-controls', panel.id);
    host.append(toggle, panel);
    const show = () => {
      const open = expanded === task.id;
      toggle.innerHTML = icon('terminal') + (open ? 'Свернуть Python' : 'Открыть Python');
      toggle.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (open) mount(panel, task.id, true);
      else { unmount(); panel.replaceChildren(); }
    };
    toggle.onclick = () => { expanded = expanded === task.id ? '' : task.id; show(); };
    show();
  }
  function mount(host, id, inline = false) {
    unmount();
    const key = 'ege-python-v1:' + id;
    const initial = inline ? '' : id === 'main' ? starter : examples[id](getTopic(id).template);
    let draft = drafts.get(id);
    if (!draft) {
      draft = { code: initial, input: '', output: '', status: '', kind: '', file: null };
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (typeof saved?.code === 'string') draft.code = saved.code;
        if (typeof saved?.input === 'string') draft.input = saved.input;
      } catch {}
      drafts.set(id, draft);
    }
    const picker = inline ? '' : `<div class="py-picker">
      <select aria-label="Программа или пример">
        <option value="main">Мой код</option>
        <optgroup label="Примеры ЕГЭ">${topics.filter(t => hasExample(t.id)).map(t =>
          '<option value="' + t.id + '">№ ' + t.num + ' · ' + esc(t.title) + '</option>').join('')}</optgroup>
      </select></div>`;
    host.innerHTML = `<section class="card py-shell" aria-label="Редактор Python">
      <div class="py-tools">
        <div class="py-file">${icon('code')} main.py</div>
        ${picker}
        <div class="py-buttons">
          <button type="button" class="icon-btn py-reset" title="Восстановить исходный код" aria-label="Восстановить исходный код">${icon('refresh')}</button>
          <button type="button" class="icon-btn py-copy" title="Копировать код" aria-label="Копировать код">${icon('copy')}</button>
          <button type="button" class="btn primary py-run" title="Запустить (Ctrl + Enter)"></button>
        </div>
      </div>
      <div class="py-work">
        <div class="py-source"><textarea aria-label="Код Python" spellcheck="false" autocapitalize="off" placeholder="# Напиши решение здесь"></textarea></div>
        <div class="py-io">
          <div class="py-in">
            <div class="py-line"><label for="py-input">Ввод <code>input()</code></label>
              <input type="file" id="py-upload" hidden>
              <button type="button" class="py-attach"></button>
            </div>
            <textarea id="py-input" spellcheck="false" placeholder="По одной строке на каждый input()"></textarea>
          </div>
          <div class="py-out">
            <div class="py-line"><strong>Вывод</strong><span class="py-status" role="status"></span></div>
            <pre tabindex="0" aria-label="Вывод программы"></pre>
          </div>
        </div>
      </div>
      <div class="py-foot"><span class="py-saved"></span><span>Ctrl + Enter · Запустить</span></div>
    </section>`;
    const el = selector => host.querySelector(selector);
    const source = el('.py-source textarea'), input = el('#py-input'), run = el('.py-run');
    const output = el('pre'), status = el('.py-status'), saved = el('.py-saved');
    const upload = el('#py-upload'), attach = el('.py-attach'), pickerEl = el('select');
    let editor, worker, timer, destroyed = false, started;
    function save() {
      draft.code = editor ? editor.getValue() : source.value;
      draft.input = input.value;
      try {
        localStorage.setItem(key, JSON.stringify({code: draft.code, input: draft.input}));
        saved.textContent = 'Сохранено в браузере';
      } catch { saved.textContent = 'Не удалось сохранить черновик'; }
    }
    source.value = draft.code;
    input.value = draft.input;
    source.oninput = input.oninput = save;
    saved.textContent = 'Автосохранение в браузере';
    if (pickerEl) {
      pickerEl.value = id;
      pickerEl.onchange = () => { selected = pickerEl.value; mount(host, selected); };
    }
    function fileLabel() {
      attach.textContent = draft.file ? draft.file.name + ' ×' : '+ Файл';
      attach.title = draft.file ? 'Убрать файл ' + draft.file.name : 'Прикрепить файл для open()';
    }
    fileLabel();
    attach.onclick = () => {
      if (draft.file) { draft.file = null; upload.value = ''; fileLabel(); }
      else upload.click();
    };
    upload.onchange = () => {
      const file = upload.files[0];
      if (!file) return;
      if (file.size > 20 * 1024 * 1024) { upload.value = ''; toast('Выбери файл до 20 МБ.'); return; }
      draft.file = file;
      fileLabel();
    };
    el('.py-copy').onclick = () => copyText(draft.code);
    el('.py-reset').onclick = () => {
      if (draft.code === initial || !confirm(inline ? 'Очистить код решения?' : 'Заменить код исходным примером?')) return;
      if (editor) editor.setValue(initial);
      else { source.value = initial; save(); }
      draft.output = draft.kind = draft.status = '';
      paint();
    };
    function paint() {
      status.textContent = draft.status;
      status.dataset.kind = draft.kind;
      output.textContent = draft.output || (worker ? '' : draft.kind === 'ok' ? 'Программа ничего не вывела.' : 'Здесь появится результат запуска.');
      output.classList.toggle('py-empty', !draft.output);
      output.classList.toggle('py-failed', draft.kind === 'error');
      run.innerHTML = worker ? icon('stop') + 'Остановить' : icon('play') + 'Запустить';
      run.className = 'btn py-run ' + (worker ? 'danger' : 'primary');
      run.title = worker ? 'Остановить выполнение' : 'Запустить (Ctrl + Enter)';
      attach.disabled = el('.py-reset').disabled = !!worker;
    }
    function finish(label, kind = '', error = '') {
      clearTimeout(timer);
      worker?.terminate();
      worker = null;
      draft.status = label;
      draft.kind = kind;
      if (error) draft.output += (draft.output ? '\n' : '') + error;
      paint();
    }
    const fail = () => finish('Ошибка запуска', 'error', 'Не удалось запустить Python. Обнови страницу и попробуй снова.');
    function execute() {
      if (worker) return;
      if (!draft.code.trim()) { toast('Сначала введи код.'); (editor || source).focus(); return; }
      draft.output = draft.kind = '';
      draft.status = 'Загрузка Python…';
      try {
        worker = new Worker('py/runner.js');
        if (output.getBoundingClientRect().bottom > window.innerHeight) {
          el('.py-out').scrollIntoView({block: 'nearest'});
        }
        paint();
        timer = setTimeout(fail, 60000);
        worker.onerror = fail;
        worker.onmessage = ({ data }) => {
          if (data.type === 'ready') {
            clearTimeout(timer);
            timer = setTimeout(() => finish('Лимит времени', 'error', 'Выполнение остановлено через 30 с. Проверь условия циклов.'), 30000);
            draft.status = 'Выполняется…';
            started = performance.now();
            paint();
          } else if (data.type === 'text' && typeof data.value === 'string') {
            draft.output += data.value;
            output.classList.remove('py-empty');
            output.append(data.value);
          } else if (data.type === 'done') {
            if (data.error) finish('Ошибка', 'error', data.error);
            else finish('Готово · ' + Math.round(performance.now() - started) + ' мс', 'ok');
          }
        };
        worker.postMessage({code: draft.code, input: draft.input, file: draft.file});
      } catch { fail(); }
    }
    run.onclick = () => worker ? finish('Остановлено') : execute();
    host.onkeydown = e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); execute(); }
    };
    paint();
    loadEditor().then(() => {
      if (destroyed) return;
      const focused = document.activeElement === source;
      editor = CodeMirror.fromTextArea(source, {
        mode: 'python', lineNumbers: true, indentUnit: 4, tabSize: 4,
        screenReaderLabel: 'Код Python', matchBrackets: true, autoCloseBrackets: true,
        inputStyle: 'textarea', extraKeys: {
          Tab: cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.execCommand('insertSoftTab'),
          'Shift-Tab': 'indentLess', 'Ctrl-Enter': execute, 'Cmd-Enter': execute
        }
      });
      editor.on('change', save);
      if (focused) editor.focus();
    }).catch(() => { if (!destroyed) toast('Редактор доступен без подсветки синтаксиса.'); });
    dispose = () => {
      destroyed = true;
      if (worker) finish('Остановлено');
      editor?.toTextArea();
      host.onkeydown = null;
    };
  }
  return { page, practice, unmount, hasExample, open(id) { selected = id; go('python'); } };
})();
