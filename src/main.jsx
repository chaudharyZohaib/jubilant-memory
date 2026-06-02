import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sparkles, Clipboard, Download, Trash2, Link as LinkIcon, RefreshCw, FileText, Wand2 } from 'lucide-react';
import './styles.css';

const MODES = [
  { id: 'short', label: 'Short Summary', desc: 'Fast and simple' },
  { id: 'detailed', label: 'Detailed Brief', desc: 'More explanation' },
  { id: 'bullets', label: 'Bullet Points', desc: 'Easy revision' },
  { id: 'rewrite', label: 'Rewrite Text', desc: 'Better wording' },
  { id: 'simple', label: 'Simple Explain', desc: 'Student-friendly' },
  { id: 'keypoints', label: 'Key Points', desc: 'Main ideas only' },
  { id: 'poetry', label: 'Poetry Meaning', desc: 'Theme and meaning' }
];

const TONES = ['student-friendly', 'simple', 'formal', 'professional', 'casual'];
const LENGTHS = ['short', 'medium', 'detailed'];

function makeRelatedLinks(text, relatedTerms = []) {
  const fallbackWords = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((word) => word.length > 4)
    .slice(0, 5);

  const terms = relatedTerms?.length ? relatedTerms : fallbackWords;
  const query = encodeURIComponent(terms.slice(0, 4).join(' ') || 'study material');

  return [
    { name: 'Google Search', url: `https://www.google.com/search?q=${query}` },
    { name: 'Wikipedia', url: `https://en.wikipedia.org/wiki/Special:Search?search=${query}` },
    { name: 'YouTube Explanation', url: `https://www.youtube.com/results?search_query=${query}+explained` },
    { name: 'Khan Academy', url: `https://www.khanacademy.org/search?page_search_query=${query}` },
    { name: 'Britannica', url: `https://www.britannica.com/search?query=${query}` }
  ];
}

function App() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState('short');
  const [tone, setTone] = useState('student-friendly');
  const [length, setLength] = useState('medium');
  const [customDemand, setCustomDemand] = useState('');
  const [result, setResult] = useState('');
  const [provider, setProvider] = useState('');
  const [warning, setWarning] = useState('');
  const [relatedTerms, setRelatedTerms] = useState([]);
  const [loading, setLoading] = useState(false);

  const wordCount = useMemo(() => text.trim() ? text.trim().split(/\s+/).length : 0, [text]);
  const charCount = text.length;
  const relatedLinks = useMemo(() => makeRelatedLinks(text || result, relatedTerms), [text, result, relatedTerms]);

  async function handleGenerate() {
    if (text.trim().length < 5) {
      setWarning('Please paste some text first.');
      return;
    }

    setLoading(true);
    setWarning('');
    setResult('');
    setProvider('');

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, mode, tone, length, customDemand })
      });

      const data = await response.json();

      if (!response.ok && data.error) {
        setWarning(data.error);
        return;
      }

      setResult(data.result || 'No result returned. Try again with shorter text.');
      setProvider(data.provider || 'unknown');
      setWarning(data.warning || '');
      setRelatedTerms(data.relatedTerms || []);
    } catch (error) {
      setWarning('Connection issue. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    setWarning('Result copied to clipboard.');
  }

  function downloadResult() {
    if (!result) return;
    const content = `AI Text Summarizer & Smart Rewriter\n\nMode: ${mode}\nTone: ${tone}\nLength: ${length}\n\nResult:\n${result}\n\nRelated Links:\n${relatedLinks.map((l) => `${l.name}: ${l.url}`).join('\n')}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-summary-result.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearAll() {
    setText('');
    setResult('');
    setWarning('');
    setRelatedTerms([]);
    setCustomDemand('');
    setProvider('');
  }

  return (
    <main className="app">
      <section className="hero">
        <div className="badge"><Sparkles size={15} /> AI Project · Vercel + Groq</div>
        <h1>AI Text Summarizer & Smart Rewriter</h1>
        <p>Paste an article, blog, news text, paragraph, poetry, or notes. Choose what you want, and the tool summarizes, rewrites, explains, or converts it into bullet points.</p>
      </section>

      <section className="stats">
        <div><strong>{wordCount}</strong><span>Words</span></div>
        <div><strong>{charCount}</strong><span>Characters</span></div>
        <div><strong>{result ? 'Ready' : 'Waiting'}</strong><span>Status</span></div>
      </section>

      <section className="grid">
        <div className="panel input-panel">
          <div className="panel-title"><FileText size={18} /> Paste Your Text</div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your article, blog, news, paragraph, poetry, or study notes here..."
          />

          <div className="row">
            <label>
              Tone
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Length
              <select value={length} onChange={(e) => setLength(e.target.value)}>
                {LENGTHS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>

          <label className="demand">
            Custom demand / instruction
            <input
              value={customDemand}
              onChange={(e) => setCustomDemand(e.target.value)}
              placeholder="Example: make it for class 10, make it formal, explain like a teacher..."
            />
          </label>
        </div>

        <div className="panel options-panel">
          <div className="panel-title"><Wand2 size={18} /> What do you want?</div>
          <div className="modes">
            {MODES.map((item) => (
              <button
                key={item.id}
                className={mode === item.id ? 'mode active' : 'mode'}
                onClick={() => setMode(item.id)}
              >
                <strong>{item.label}</strong>
                <span>{item.desc}</span>
              </button>
            ))}
          </div>

          <button className="generate" onClick={handleGenerate} disabled={loading}>
            {loading ? <><RefreshCw className="spin" size={18} /> Generating...</> : <><Sparkles size={18} /> Generate Result</>}
          </button>

          <button className="clear" onClick={clearAll}><Trash2 size={16} /> Clear</button>
        </div>
      </section>

      {(warning || provider) && (
        <section className={provider === 'local-fallback' ? 'notice warn' : 'notice'}>
          {provider && <span>Mode used: <b>{provider === 'groq' ? 'Real Groq AI' : 'Free local fallback'}</b></span>}
          {warning && <span>{warning}</span>}
        </section>
      )}

      <section className="panel result-panel">
        <div className="result-header">
          <div className="panel-title"><Sparkles size={18} /> Result</div>
          <div className="actions">
            <button onClick={copyResult} disabled={!result}><Clipboard size={16} /> Copy</button>
            <button onClick={downloadResult} disabled={!result}><Download size={16} /> Download</button>
          </div>
        </div>
        <pre>{result || 'Your generated summary, rewrite, bullet points, or explanation will appear here.'}</pre>
      </section>

      <section className="panel links-panel">
        <div className="panel-title"><LinkIcon size={18} /> Related Study / Web Links</div>
        <div className="links">
          {relatedLinks.map((link) => (
            <a key={link.name} href={link.url} target="_blank" rel="noreferrer">{link.name}</a>
          ))}
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
