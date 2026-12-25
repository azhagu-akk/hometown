import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ImagePlus,
  Search,
  X,
} from 'lucide-react';
import { cn } from '../../utils/formatters.js';

/* -------------------------------------------------------------------------- */
/*                                CustomSelect                                */
/* -------------------------------------------------------------------------- */

export function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  size = 'md',
  className = '',
  buttonClassName = '',
  searchable = false,
  disabled = false,
  align = 'left',
  name,
  id,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string'
          ? { value: opt, label: opt }
          : { value: opt.value, label: opt.label, hint: opt.hint, icon: opt.icon }
      ),
    [options]
  );

  const selected = normalizedOptions.find((opt) => String(opt.value) === String(value));

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return normalizedOptions;
    const q = query.trim().toLowerCase();
    return normalizedOptions.filter(
      (opt) => opt.label.toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q)
    );
  }, [normalizedOptions, searchable, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleSelect = (val) => {
    if (onChange) onChange(val);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapperRef} className={cn('relative w-full', className)}>
      {name && <input type="hidden" name={name} value={value ?? ''} />}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-xl border bg-surface text-fg transition-all cursor-pointer text-left',
          open
            ? 'border-emerald-600 ring-3 ring-emerald-600/15'
            : 'border-border hover:border-emerald-500/50',
          size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2.5 text-sm',
          disabled && 'opacity-60 cursor-not-allowed',
          buttonClassName
        )}
      >
        <span className={cn('truncate', !selected && 'text-fg-muted')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'shrink-0 text-fg-muted transition-transform duration-150',
            size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4',
            open && 'rotate-180 text-emerald-700 dark:text-emerald-400'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute z-50 mt-1.5 min-w-full w-max max-w-xs rounded-2xl border border-border bg-surface shadow-xl overflow-hidden',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {searchable && (
            <div className="p-2 border-b border-border bg-surface-muted/40">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-fg-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter options..."
                  className="w-full rounded-lg border border-border bg-surface pl-8 pr-2.5 py-1.5 text-xs text-fg focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          )}

          <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-center text-xs text-fg-muted">No matching options</p>
            ) : (
              filtered.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer',
                      size === 'sm' ? 'text-xs' : 'text-sm',
                      isSelected
                        ? 'bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'text-fg hover:bg-surface-muted'
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && (
                        <span className="block text-[11px] font-normal text-fg-muted truncate">
                          {opt.hint}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               PasswordInput                                */
/* -------------------------------------------------------------------------- */

export const PasswordInput = forwardRef(function PasswordInput(
  { className = '', placeholder = '••••••••', autoComplete = 'current-password', ...props },
  ref
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={cn('input-field !pr-11', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-fg-muted hover:text-fg hover:bg-surface-muted transition-colors cursor-pointer"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/*                                ToggleSwitch                                */
/* -------------------------------------------------------------------------- */

export function ToggleSwitch({ checked, onChange, label, description, disabled = false }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        {label && <p className="text-sm font-medium text-fg">{label}</p>}
        {description && <p className="text-xs text-fg-muted mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        disabled={disabled}
        aria-checked={Boolean(checked)}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-3 focus:ring-emerald-600/20',
          checked ? 'bg-emerald-700 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              CustomDatePicker                              */
/* -------------------------------------------------------------------------- */

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CustomDatePicker({ value, onChange, placeholder = 'Choose a date', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selectedDate = value ? new Date(`${value}T00:00:00`) : null;
  const [viewDate, setViewDate] = useState(() => selectedDate || new Date());

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = toISODate(new Date());

  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));

  const displayLabel = selectedDate
    ? selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : placeholder;

  return (
    <div ref={ref} className={cn('relative w-full', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-left cursor-pointer transition-all',
          open ? 'border-emerald-600 ring-3 ring-emerald-600/15' : 'border-border hover:border-emerald-500/50'
        )}
      >
        <span className={cn('truncate', !selectedDate && 'text-fg-muted')}>{displayLabel}</span>
        <Calendar className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-72 rounded-2xl border border-border bg-surface p-3.5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="rounded-lg p-1.5 hover:bg-surface-muted text-fg-muted hover:text-fg cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-display text-sm font-semibold text-fg">
              {viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="rounded-lg p-1.5 hover:bg-surface-muted text-fg-muted hover:text-fg cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-fg-muted">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, idx) => {
              if (!date) return <span key={`empty-${idx}`} />;
              const iso = toISODate(date);
              const isSelected = value === iso;
              const isToday = iso === todayStr;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-8 w-8 mx-auto rounded-lg text-xs font-medium flex items-center justify-center transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-emerald-800 text-white font-semibold dark:bg-emerald-600'
                      : isToday
                        ? 'border border-orange-500 text-orange-600 font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/30'
                        : 'text-fg hover:bg-surface-muted'
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setViewDate(today);
                onChange(toISODate(today));
                setOpen(false);
              }}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Today
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-xs text-fg-muted hover:text-fg cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              ColorSwatchPicker                             */
/* -------------------------------------------------------------------------- */

const SWATCH_COLORS = [
  '#059669',
  '#047857',
  '#0284c7',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#dc2626',
  '#ea580c',
  '#d97706',
  '#475569',
];

export function ColorSwatchPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-2">
      {SWATCH_COLORS.map((hex) => {
        const active = value?.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            title={hex}
            aria-label={`Select color ${hex}`}
            className={cn(
              'h-6 w-6 rounded-full flex items-center justify-center transition-transform cursor-pointer',
              active ? 'scale-110 ring-2 ring-offset-2 ring-emerald-700 dark:ring-offset-surface' : 'hover:scale-105'
            )}
            style={{ backgroundColor: hex }}
          >
            {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                FileDropzone                                */
/* -------------------------------------------------------------------------- */

const ALLOWED_DROP_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const MAX_DROP_SIZE_BYTES = 5 * 1024 * 1024;

export function FileDropzone({
  file,
  currentUrl = '',
  onChange,
  label = 'Click or drag to upload an image',
  hint = 'PNG, JPG, WebP, GIF up to 5MB',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = (nextFile) => {
    if (!nextFile) return;
    if (!ALLOWED_DROP_MIMES.has(nextFile.type)) {
      toast.error('Please choose a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (nextFile.size > MAX_DROP_SIZE_BYTES) {
      toast.error('Image must be 5MB or smaller.');
      return;
    }
    onChange(nextFile);
  };

  const handleInputChange = (e) => {
    const picked = e.target.files?.[0] || null;
    e.target.value = '';
    handleFile(picked);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0] || null;
    handleFile(dropped);
  };

  const shownUrl = previewUrl || currentUrl;

  return (
    <div className="min-w-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleInputChange}
        className="hidden"
      />
      {shownUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'relative rounded-2xl overflow-hidden border bg-surface-muted transition-colors',
            dragging ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-border'
          )}
        >
          <img
            src={shownUrl}
            alt={file ? 'Selected preview' : 'Current uploaded image'}
            className="h-36 sm:h-44 w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black/60 px-3 py-2 text-xs text-white backdrop-blur-sm">
            <span className="truncate min-w-0">
              {file ? file.name : 'Current uploaded image'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg bg-white/20 px-2.5 py-1 hover:bg-white/30 cursor-pointer"
              >
                Change
              </button>
              {file && (
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="rounded-lg bg-red-600/85 p-1 hover:bg-red-600 cursor-pointer"
                  aria-label="Remove newly selected image"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'w-full rounded-2xl border-2 border-dashed px-4 py-6 sm:py-7 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer text-center',
            dragging
              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35'
              : 'border-border bg-surface-muted/40 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20'
          )}
        >
          <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <ImagePlus className="h-5 w-5" />
          </div>
          <span className="text-sm font-medium text-fg">{label}</span>
          <span className="text-xs text-fg-muted">{hint}</span>
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 PromptModal                                */
/* -------------------------------------------------------------------------- */

export function PromptModal({
  open,
  title,
  description,
  label = 'Notes',
  placeholder = 'Write your note here...',
  confirmLabel = 'Submit',
  loading = false,
  onClose,
  onSubmit,
}) {
  const [value, setValue] = useState('');

  useEffect(() => {
    if (open) setValue('');
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(value.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="card-base w-full max-w-md p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-fg">{title}</h3>
            {description && <p className="text-xs text-fg-muted mt-1">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-fg-muted hover:bg-surface-muted cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1.5">{label}</label>
            <textarea
              rows={3}
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder}
              className="input-field resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
