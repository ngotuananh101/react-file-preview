import { useEffect, useRef, useState } from 'react';

const languages = new Map([
  ['text/css', 'css'], ['text/html', 'html'], ['text/markdown', 'markdown'],
  ['text/javascript', 'javascript'], ['text/typescript', 'typescript'],
  ['text/xml', 'xml'], ['text/yaml', 'yaml'], ['text/x-yaml', 'yaml'],
  ['text/x-python', 'python'], ['text/x-shellscript', 'shell'],
  ['application/javascript', 'javascript'], ['application/yaml', 'yaml'], ['application/x-yaml', 'yaml'],
  ['application/xml', 'xml'], ['image/svg+xml', 'xml'],
]);

async function loadEditor() {
  const [monaco] = await Promise.all([
    import('monaco-editor/esm/vs/editor/editor.api.js'),
    import('monaco-editor/esm/vs/basic-languages/monaco.contribution.js'),
  ]);
  return monaco;
}

type Monaco = Awaited<ReturnType<typeof loadEditor>>;

type Props = { text: string; mime: string; className?: string; theme: 'light' | 'dark' };

export function TextEditor({ text, mime, className, theme }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [monaco, setMonaco] = useState<Monaco>();
  const [failed, setFailed] = useState(false);
  const model = useRef<ReturnType<Monaco['editor']['createModel']> | null>(null);

  useEffect(() => {
    let active = true;
    void loadEditor().then((api) => {
      if (active) setMonaco(api);
    }, () => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!monaco || !host.current) return;
    const current = monaco.editor.createModel('');
    let editor;
    try {
      editor = monaco.editor.create(host.current, {
        model: current, readOnly: true, domReadOnly: true, automaticLayout: true,
        ariaLabel: 'File source', minimap: { enabled: false }, links: false,
        wordWrap: 'on', scrollBeyondLastLine: false, padding: { top: 12, bottom: 12 },
      });
    } catch {
      current.dispose();
      setFailed(true);
      return;
    }
    model.current = current;
    return () => {
      model.current = null;
      editor.dispose();
      current.dispose();
    };
  }, [monaco]);

  useEffect(() => {
    if (!monaco || !model.current) return;
    model.current.setValue(text);
    monaco.editor.setModelLanguage(model.current, languages.get(mime) ?? (mime.endsWith('+xml') ? 'xml' : mime === 'application/json' || mime.endsWith('+json') ? 'javascript' : 'plaintext'));
  }, [monaco, text, mime]);

  useEffect(() => {
    monaco?.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
  }, [monaco, theme]);

  return <div className={className}>
    <div ref={host} style={{ height: '24rem', width: '100%', display: !monaco || failed ? 'none' : undefined }} />
    {(!monaco || failed) && <pre aria-label="File source" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: '24rem', overflow: 'auto' }}>{text}</pre>}
  </div>;
}
