// A fresh worker per run keeps imports, variables and uploaded files local to that run.
self.onmessage = async ({ data: { code, input, file } }) => {
  const send = self.postMessage.bind(self);
  let ready = false;
  try {
    importScripts('pyodide.js');
    const py = await loadPyodide({ indexURL: new URL('.', self.location.href).href });
    if (file) py.FS.writeFile(file.name, new Uint8Array(await file.arrayBuffer()));
    py.globals.set('_source', code);
    py.globals.set('_input', input);
    let remaining = 64000;
    const decoder = new TextDecoder();
    const write = bytes => {
      if (remaining > 0) {
        const part = bytes.subarray(0, remaining);
        remaining -= part.length;
        send({ type: 'text', value: decoder.decode(part, { stream: true }) });
        if (!remaining) send({ type: 'text', value: '\n… Вывод ограничен 64 КБ.' });
      }
      return bytes.length;
    };
    py.setStdout({write});
    py.setStderr({write});
    ready = true;
    send({type: 'ready'});
    const error = py.runPython(String.raw`
import io, sys, traceback, linecache
sys.stdin = sys.__stdin__ = io.StringIO(_input)
sys.argv = ["main.py"]
linecache.cache["main.py"] = (len(_source), None, _source.splitlines(True), "main.py")
scope = {"__name__": "__main__", "__file__": "main.py"}
error = ""
try:
    exec(compile(_source, "main.py", "exec"), scope)
except SystemExit as exc:
    if exc.code not in (0, None):
        error = "SystemExit: " + str(exc.code)
except BaseException as exc:
    error = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__.tb_next, limit=-10))
    if isinstance(exc, EOFError):
        error += "\nДобавь строки для input() в поле «Ввод» и запусти код снова."
    elif isinstance(exc, FileNotFoundError):
        error += "\nПрикрепи файл с таким же именем перед запуском."
sys.__stdout__.flush()
sys.__stderr__.flush()
error[:8000]
`);
    send({type:'done', error});
  } catch (e) {
    send({type:'done', error: ready ? String(e.message).slice(-2000) :
      'Не удалось загрузить Python. Проверь подключение и повтори запуск.'});
  }
};
