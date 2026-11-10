import { CodeBlock } from '@/components/site/CodeBlock';

const SNIPPET = `import { Toaster, toast } from 'react-boing';

export function App() {
  return (
    <>
      <Toaster />
      <button onClick={() => toast.success('Changes saved')}>
        Save
      </button>
    </>
  );
}`;

const TOKEN = /('[^']*'|\b(?:import|from|export|function|return)\b|<\/?[A-Za-z]*|(?<!=)\/?>|\btoast\b|\.\w+(?=\())/g;

/** Text colour class for one token of SNIPPET (palette blues only). Returns a Tailwind class. */
function tokenClass(token: string): string {
  if (token.startsWith("'")) {
    return 'text-sky';
  }
  if (token.startsWith('<') || token.endsWith('>')) {
    return 'text-white/55';
  }
  if (token === 'toast' || token.startsWith('.')) {
    return 'text-white';
  }
  return 'text-[#8fb0ff]';
}

/** SNIPPET split on TOKEN: plain text at even indexes, tokens at odd ones. Computed once. */
const PARTS = SNIPPET.split(TOKEN);

/** Dark code frame with the minimal Boing setup in light syntax colours, plus a copy button. Returns the shared CodeBlock. */
export function CodeSample() {
  return (
    <CodeBlock label="App.tsx" className="shadow-frame">
      <pre>
        <code>{PARTS.map((part, i) => (i % 2 ? <span key={i} className={tokenClass(part)}>{part}</span> : part))}</code>
      </pre>
    </CodeBlock>
  );
}
