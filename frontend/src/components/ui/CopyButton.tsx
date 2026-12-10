import { type ComponentProps, useEffect, useState } from 'react';
import { Button } from './Button';

type Outcome = { failed: boolean };

export function CopyButton({ text, children, ...props }: Omit<ComponentProps<typeof Button>, 'onClick'> & { text: string }) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const result = outcome?.failed ? 'Copy Failed' : 'Copied';

  useEffect(() => {
    if (!outcome) return;
    const timer = setTimeout(() => setOutcome(null), 2000);
    return () => clearTimeout(timer);
  }, [outcome]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setOutcome({ failed: false });
    } catch {
      setOutcome({ failed: true });
    }
  }

  return (
    <>
      <Button variant="ghost" size="xs" {...props} onClick={copy}>
        <span className="grid">
          <span className={`[grid-area:1/1] ${outcome ? 'invisible' : ''}`}>{children}</span>
          <span className={`[grid-area:1/1] ${outcome ? '' : 'invisible'}`}>{result}</span>
        </span>
      </Button>
      <span aria-live="polite" className="sr-only">
        {outcome ? result : ''}
      </span>
    </>
  );
}
