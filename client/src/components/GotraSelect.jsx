import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';
import { GOTRA_LIST } from '../constants/gotras';

/**
 * Searchable Gotra combobox allowing users to either select from the
 * official Gotra options or type their own Gotra directly.
 */
const GotraSelect = ({
  id = 'gotra',
  value = '',
  onChange,
  required = true,
  hasError = false,
  inputClassName = '',
  placeholder = 'ಗೋತ್ರ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ / Select or type your Gotra'
}) => {
  const [open, setOpen] = useState(false);
  const [showAllOnFocus, setShowAllOnFocus] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setShowAllOnFocus(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredGotras = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q || showAllOnFocus) return GOTRA_LIST;
    return GOTRA_LIST.filter((g) => g.toLowerCase().includes(q));
  }, [value, showAllOnFocus]);

  const handleInputChange = (e) => {
    setShowAllOnFocus(false);
    setOpen(true);
    onChange(e.target.value);
  };

  const handleSelectOption = (gotra) => {
    onChange(gotra);
    setShowAllOnFocus(false);
    setOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
    setShowAllOnFocus(true);
    setOpen(true);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          id={id}
          name={id}
          value={value}
          onChange={handleInputChange}
          onFocus={() => {
            setShowAllOnFocus(true);
            setOpen(true);
          }}
          required={required}
          maxLength={120}
          autoComplete="off"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          className={
            inputClassName ||
            `flex h-10 w-full rounded-md border ${
              hasError ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
            } bg-transparent pl-3 pr-16 py-1 text-sm shadow-sm transition-colors focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 font-kannada`
          }
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear Gotra"
              className="p-1 rounded text-slate-400 hover:text-maroon-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowAllOnFocus(true);
              setOpen((prev) => !prev);
            }}
            aria-label="Toggle Gotra options"
            className="p-1 rounded text-slate-500 hover:text-maroon-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute z-40 mt-1 w-full max-h-60 overflow-y-auto rounded-xl border border-gold-400 bg-white shadow-xl py-1 text-sm"
        >
          {filteredGotras.length > 0 ? (
            filteredGotras.map((gotra, idx) => {
              const isSelected = value.trim() === gotra;
              return (
                <button
                  key={gotra}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectOption(gotra);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 font-kannada transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-maroon-800 text-gold-200 font-bold'
                      : 'text-slate-800 hover:bg-amber-50 hover:text-maroon-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono w-6 shrink-0 ${isSelected ? 'text-gold-300' : 'text-slate-400'}`}>
                      {idx + 1}.
                    </span>
                    <span>{gotra}</span>
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-gold-300 shrink-0" />}
                </button>
              );
            })
          ) : (
            <div className="px-3 py-2.5 text-xs text-slate-600 font-kannada">
              ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ — ನಿಮ್ಮ ಗೋತ್ರವನ್ನು ನೇರವಾಗಿ ಟೈಪ್ ಮಾಡಲಾಗಿದೆ:{' '}
              <span className="font-bold text-maroon-900">"{value}"</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GotraSelect;
