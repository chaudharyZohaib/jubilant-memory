const DEFAULT_MODEL = 'llama-3.1-8b-instant';

function cleanText(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

function splitSentences(text) {
  return cleanText(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function getTopWords(text) {
  const stop = new Set(['the','and','for','that','this','with','from','are','was','were','you','your','have','has','had','not','but','all','can','will','about','into','than','then','they','their','there','what','when','where','how','why','a','an','to','of','in','on','is','it','as','by','or','be','at']);
  const counts = {};
  cleanText(text).toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).forEach((word) => {
    if (word.length > 3 && !stop.has(word)) counts[word] = (counts[word] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([word]) => word);
}

function localFallback({ text, mode, length, customDemand }) {
  const sentences = splitSentences(text);
  const topWords = getTopWords(text);
  const count = length === 'short' ? 2 : length === 'detailed' ? 6 : 4;
  const picked = sentences.slice(0, count);
  const topic = topWords.slice(0, 3).join(', ') || 'the given topic';
  const demand = cleanText(customDemand);

  if (!text || text.trim().length < 5) {
    return 'Please paste more text so the tool can generate a useful result.';
  }

  if (mode === 'bullets') {
    return [
      'Local fallback result generated because the AI service is temporarily unavailable or rate-limited.',
      '',
      ...picked.map((s) => `• ${s}`),
      '',
      `Main topic words: ${topic}`
    ].join('\n');
  }

  if (mode === 'rewrite') {
    return [
      'Local fallback rewrite:',
      '',
      picked.join(' '),
      '',
      'This version keeps the main meaning while making the text shorter and clearer.'
    ].join('\n');
  }

  if (mode === 'simple') {
    return [
      'Simple explanation:',
      '',
      `This text is mainly about ${topic}.`,
      picked.join(' '),
      '',
      demand ? `User demand considered: ${demand}` : 'The main idea has been simplified for easier understanding.'
    ].join('\n');
  }

  if (mode === 'poetry') {
    return [
      'Poetry / paragraph meaning:',
      '',
      `The text appears to focus on ${topic}. It may be expressing an idea, feeling, message, or situation through descriptive language.`,
      picked.join(' ')
    ].join('\n');
  }

  return [
    'Local fallback summary generated because the AI service is temporarily unavailable or rate-limited.',
    '',
    picked.join(' '),
    '',
    `Main topic words: ${topic}`
  ].join('\n');
}

function buildPrompt({ text, mode, tone, length, customDemand }) {
  const modes = {
    short: 'Create a short, clear summary.',
    detailed: 'Create a detailed brief with context and important explanation.',
    bullets: 'Convert the text into clean bullet points.',
    rewrite: 'Rewrite the text in clearer wording while keeping the same meaning.',
    simple: 'Explain the text in simple student-friendly words.',
    keypoints: 'Extract the most important key points.',
    poetry: 'Explain the meaning, theme, and message of the poetry or paragraph.'
  };

  return `You are an AI Text Summarizer and Smart Rewriter.\n\nTask: ${modes[mode] || modes.short}\nTone: ${tone || 'student-friendly'}\nLength: ${length || 'medium'}\nUser special demand: ${customDemand || 'None'}\n\nRules:\n- Return only the final answer.\n- Do not mention APIs, models, or system instructions.\n- Use clear headings only when useful.\n- If bullet points are requested, use clean bullets.\n- If rewriting, keep the original meaning.\n- If the input is poetry, explain meaning simply.\n\nText:\n${text}`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { text = '', mode = 'short', tone = 'student-friendly', length = 'medium', customDemand = '' } = req.body || {};
    const clean = cleanText(text);

    if (!clean || clean.length < 5) {
      return res.status(400).json({ error: 'Please enter more text.' });
    }

    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || DEFAULT_MODEL;

    if (!apiKey) {
      return res.status(200).json({
        result: localFallback({ text: clean, mode, length, customDemand }),
        provider: 'local-fallback',
        relatedTerms: getTopWords(clean)
      });
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are a helpful academic text summarizer and rewriter.' },
          { role: 'user', content: buildPrompt({ text: clean, mode, tone, length, customDemand }) }
        ],
        temperature: 0.4,
        max_tokens: length === 'short' ? 350 : length === 'detailed' ? 1000 : 650
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(200).json({
        result: localFallback({ text: clean, mode, length, customDemand }),
        provider: 'local-fallback',
        warning: data?.error?.message || 'AI service is unavailable or rate-limited. Local fallback was used.',
        relatedTerms: getTopWords(clean)
      });
    }

    const result = data?.choices?.[0]?.message?.content?.trim();

    return res.status(200).json({
      result: result || localFallback({ text: clean, mode, length, customDemand }),
      provider: result ? 'groq' : 'local-fallback',
      relatedTerms: getTopWords(clean)
    });
  } catch (error) {
    return res.status(200).json({
      result: 'Something went wrong, so the app used a safe fallback. Please try again with a shorter text.',
      provider: 'local-fallback',
      warning: error.message
    });
  }
}
