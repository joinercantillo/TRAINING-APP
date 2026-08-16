import { useState } from 'react';
import { CalendarDays, Keyboard } from 'lucide-react';
import { Input } from './ui';

function toDMY(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

function formatDMY(input: string): { text: string; iso: string; error: string | null } {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  let text = digits;
  if (digits.length > 4) text = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  else if (digits.length > 2) text = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length < 8) return { text, iso: '', error: null };

  const d = Number(digits.slice(0, 2));
  const m = Number(digits.slice(2, 4));
  const y = Number(digits.slice(4, 8));
  const now = new Date();
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > now.getFullYear()) {
    return { text, iso: '', error: 'Fecha no válida (DD/MM/AAAA)' };
  }
  return { text, iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, error: null };
}

export function BirthDateInput({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const [mode, setMode] = useState<'picker' | 'manual'>('picker');
  const [text, setText] = useState(value ? toDMY(value) : '');
  const [error, setError] = useState<string | null>(null);

  const handleText = (raw: string) => {
    const { text: t, iso, error: err } = formatDMY(raw);
    setText(t);
    setError(err);
    if (iso) onChange(iso);
  };

  const toggle = () => {
    setMode((m) => {
      const next = m === 'picker' ? 'manual' : 'picker';
      if (next === 'manual' && value) setText(toDMY(value));
      if (next === 'picker') setError(null);
      return next;
    });
  };

  return (
    <div className="space-y-2">
      {mode === 'picker' ? (
        <Input label="Fecha de nacimiento" type="date" required value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          label="Fecha de nacimiento"
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          value={text}
          error={error ?? undefined}
          hint="Escribe el día, mes y año."
          onChange={(e) => handleText(e.target.value)}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-1.5 text-xs font-medium text-brand-400 transition-colors hover:text-brand-300"
      >
        {mode === 'picker' ? (
          <>
            <Keyboard className="h-3.5 w-3.5" /> Escribir fecha con el teclado
          </>
        ) : (
          <>
            <CalendarDays className="h-3.5 w-3.5" /> Usar calendario
          </>
        )}
      </button>
    </div>
  );
}
