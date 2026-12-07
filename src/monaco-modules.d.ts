declare module 'monaco-editor/esm/vs/basic-languages/monaco.contribution.js';
declare module 'monaco-editor/esm/vs/editor/editor.worker.js?worker' {
  const EditorWorker: new () => Worker;
  export default EditorWorker;
}
