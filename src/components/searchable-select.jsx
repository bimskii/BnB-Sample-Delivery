'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, Loader2, ChevronDown, Plus, Building2 } from 'lucide-react';

/**
 * Dropdown dengan fitur pencarian (Searchable Select / Autocomplete).
 * props:
 *  - value: { id, label, sub } | null
 *  - onSelect(item|null)
 *  - fetcher(term) => Promise<[ {id, label, sub} ]>
 *  - allowCreate + onCreate: tampilkan tombol "Tambah Customer Baru"
 */
export default function SearchableSelect({
  value,
  onSelect,
  fetcher,
  allowCreate = false,
  onCreate,
  placeholder = 'Ketik untuk mencari...',
  disabled = false,
  createLabel = 'Tambah Customer Baru',
  emptyText = 'Tidak ada hasil. Gunakan opsi tambah baru.',
}) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const boxRef = useRef(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    const seq = ++seqRef.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const results = (await fetcher(term)) || [];
        if (seq === seqRef.current) setOptions(results);
      } catch {
        if (seq === seqRef.current) setOptions([]);
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, term ? 250 : 0);
    return () => clearTimeout(t);
  }, [open, term]);

  useEffect(() => {
    function onDocClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function openList() {
    if (disabled) return;
    setOpen(true);
    setTerm('');
    setHighlight(-1);
  }

  function pick(item) {
    onSelect(item);
    setOpen(false);
  }

  function onKeyDown(e) {
    if (!open) return;
    const max = options.length - 1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(max, h + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(-1, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlight >= 0 && options[highlight]) pick(options[highlight]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          disabled={disabled}
          className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-8 text-sm text-gray-800 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-gray-100"
          placeholder={value ? value.label : placeholder}
          value={open ? term : ''}
          onFocus={openList}
          onClick={openList}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        {loading && open ? (
          <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-gray-400" />
        ) : (
          <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        )}
      </div>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="max-h-60 overflow-y-auto">
            {loading && options.length === 0 && (
              <div className="flex items-center gap-2 px-3 py-3 text-sm text-gray-400">
                <Loader2 size={14} className="animate-spin" /> Mencari...
              </div>
            )}
            {!loading && options.length === 0 && <div className="px-3 py-3 text-sm text-gray-400">{emptyText}</div>}
            {options.map((opt, i) => (
              <button
                key={opt.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(opt);
                }}
                onMouseEnter={() => setHighlight(i)}
                className={`flex w-full items-start gap-2 px-3 py-2 text-left ${highlight === i ? 'bg-primary-50' : 'hover:bg-gray-50'}`}
              >
                <Building2 size={15} className="mt-0.5 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-800">{opt.label}</p>
                  {opt.sub && <p className="truncate text-xs text-gray-400">{opt.sub}</p>}
                  {opt.phone && <p className="truncate text-xs text-gray-400">Telp: {opt.phone}</p>}
                </div>
              </button>
            ))}
          </div>
          {allowCreate && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setOpen(false);
                onCreate && onCreate(term);
              }}
              className="flex w-full items-center gap-2 border-t border-gray-100 bg-primary-50 px-3 py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-100"
            >
              <Plus size={15} /> {createLabel}
              {term && <span className="truncate font-normal text-primary-500">("{term}")</span>}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
