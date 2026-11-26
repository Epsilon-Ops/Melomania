import { useState } from 'react';

// Champ de saisie à puces : Entrée ou virgule valide, Retour arrière supprime la dernière
export default function ChipInput({ values, onChange, suggestions = [], placeholder, prefix = '' }) {
  const [text, setText] = useState('');

  const add = (raw) => {
    const v = raw.trim();
    setText('');
    if (!v || values.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...values, v]);
  };
  const remove = (v) => onChange(values.filter((x) => x !== v));

  const options = suggestions
    .filter((s) => !values.includes(s) && s.toLowerCase().includes(text.trim().toLowerCase()))
    .slice(0, 8);

  return (
    <div className="chip-input">
      <div className="chips">
        {values.map((v) => (
          <span className="chip" key={v}>
            {prefix}
            {v}
            <button aria-label={`Retirer ${v}`} onClick={() => remove(v)}>
              ×
            </button>
          </span>
        ))}
        <input
          value={text}
          placeholder={values.length ? '' : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add(text);
            } else if (e.key === 'Backspace' && !text && values.length) {
              remove(values[values.length - 1]);
            }
          }}
        />
      </div>
      {options.length > 0 && (
        <div className="chip-sugg">
          {options.map((s) => (
            <button key={s} className="chip ghost" onClick={() => add(s)}>
              {prefix}
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
