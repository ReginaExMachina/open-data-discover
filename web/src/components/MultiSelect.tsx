import { useEffect, useId, useRef, useState } from 'react';

/**
 * Pick any number of options from a searchable list. Picked options show as chips in the
 * field; clicking a chip's ✕, or the option again, removes it.
 */
export default function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder: string;
}) {
  const listId = useId();
  const labelId = useId();
  const optionId = (i: number) => `${listId}-${i}`;
  const input = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = query.trim().toLowerCase();
  const matches = q ? options.filter(o => o.toLowerCase().includes(q)) : options;

  useEffect(() => {
    if (open && active >= 0)
      document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
  });

  function hide() {
    setOpen(false);
    setActive(-1);
    setQuery('');
  }

  function toggle(option: string) {
    onChange(
      selected.includes(option) ? selected.filter(s => s !== option) : [...selected, option],
    );
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const n = matches.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (open && n)
        setActive(event.key === 'ArrowDown' ? (active + 1) % n : (active < 1 ? n : active) - 1);
      setOpen(true);
    } else if (event.key === 'Enter' && matches[active]) {
      event.preventDefault();
      toggle(matches[active]);
    } else if (event.key === 'Escape') {
      hide();
    } else if (event.key === 'Backspace' && !query && selected.length) {
      onChange(selected.slice(0, -1));
    }
  }

  return (
    <div className="relative">
      <span id={labelId} className="filter-label">
        {label}
      </span>
      <div
        // Clicking anywhere in the field (not on a chip) focuses the text box.
        onMouseDown={e => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            input.current?.focus();
            setOpen(true);
          }
        }}
        className="multi-select-field">
        {selected.map(s => (
          <span key={s} className="multi-select-chip">
            {s}
            <button
              type="button"
              onClick={() => toggle(s)}
              // Keep focus in the box, so the list stays put.
              onMouseDown={e => e.preventDefault()}
              aria-label={`Remove ${s}`}
              className="multi-select-chip-remove">
              ✕
            </button>
          </span>
        ))}
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-labelledby={labelId}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          placeholder={selected.length ? '' : placeholder}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={hide}
          onKeyDown={onKeyDown}
          className="min-w-[6rem] flex-1 bg-transparent py-0.5 text-sm outline-none placeholder:text-dim"
        />
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            onMouseDown={e => e.preventDefault()}
            aria-label={`Clear ${label.toLowerCase()} filter`}
            title="Clear"
            className="ml-auto shrink-0 rounded px-1 text-dim hover:text-[var(--text)]">
            ✕
          </button>
        )}
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={labelId}
        hidden={!open}
        // Keep focus in the box while clicking the list.
        onMouseDown={e => e.preventDefault()}
        className="absolute inset-x-0 top-[calc(100%+0.25rem)] z-10 max-h-72 overflow-y-auto rounded-lg border border-line bg-surface py-1 text-left text-sm shadow-lg">
        {matches.length ? (
          matches.map((o, i) => {
            const isSelected = selected.includes(o);
            return (
              <li
                key={o}
                id={optionId(i)}
                role="option"
                aria-selected={isSelected}
                data-active={i === active || undefined}
                onClick={() => toggle(o)}
                onMouseMove={() => setActive(i)}
                className="flex cursor-pointer items-center gap-2 px-3 py-1.5 data-active:bg-accent-soft">
                <span
                  aria-hidden="true"
                  className={`grid size-4 shrink-0 place-items-center rounded border text-[0.65rem] leading-none ${
                    isSelected
                      ? 'border-accent bg-accent text-surface'
                      : 'border-line'
                  }`}>
                  {isSelected && '✓'}
                </span>
                {o}
              </li>
            );
          })
        ) : (
          <li className="px-3 py-1.5 text-dim">No matches</li>
        )}
      </ul>
    </div>
  );
}
