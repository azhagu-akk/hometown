import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { toggleTheme } from '../../store/slices/uiSlice.js';
import { cn, getInitials } from '../../utils/formatters.js';

export function BackButton({ fallback = '/dashboard', label = 'Back', className = '' }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.state?.idx > 0 || window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <Tooltip content={`Go back to previous page`} position="right">
      <button
        type="button"
        onClick={handleBack}
        aria-label="Go back"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg hover:bg-surface-muted hover:border-emerald-500/40 transition-colors cursor-pointer shrink-0',
          className
        )}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>
    </Tooltip>
  );
}

export function BrandLogo({ size = 'md', showTagline = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      <div
        className={cn(
          'flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-600 text-white shadow-sm group-hover:scale-105 transition-transform',
          size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
        )}
      >
        <MapPin className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
      <div className="leading-tight">
        <span
          className={cn(
            'font-display font-bold tracking-tight text-fg block',
            size === 'sm' ? 'text-base' : 'text-lg'
          )}
        >
          Hometown <span className="text-emerald-700 dark:text-emerald-400">Hub</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-fg-muted hidden sm:block">
            Your Roots. Your People. Your Community.
          </span>
        )}
      </div>
    </Link>
  );
}

export function ThemeToggle() {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  return (
    <Tooltip content={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} position="bottom">
      <button
        type="button"
        onClick={() => dispatch(toggleTheme())}
        aria-label="Toggle color theme"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-fg-muted hover:text-fg hover:bg-surface-muted transition-colors cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>
    </Tooltip>
  );
}

export function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const sizes = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
  };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover border border-border shrink-0', sizes[size], className)}
      />
    );
  }
  return (
    <div
      className={cn(
        'rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200 font-semibold flex items-center justify-center border border-emerald-200/70 dark:border-emerald-700/50 shrink-0',
        sizes[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export function Badge({ children, variant = 'emerald', className = '' }) {
  const variants = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
    neutral: 'bg-surface-muted text-fg-muted',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    blue: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variants[variant] || variants.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ size = 'md', className = '' }) {
  const s = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return <Loader2 className={cn('animate-spin text-emerald-700 dark:text-emerald-400', s, className)} />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-fg-muted">Loading...</p>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card-base p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full skeleton" />
        <div className="space-y-2 flex-1">
          <div className="h-3.5 w-1/3 rounded skeleton" />
          <div className="h-3 w-1/4 rounded skeleton" />
        </div>
      </div>
      <div className="h-4 w-3/4 rounded skeleton" />
      <div className="h-3.5 w-full rounded skeleton" />
      <div className="h-3.5 w-5/6 rounded skeleton" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-base p-10 text-center flex flex-col items-center justify-center gap-3">
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="text-sm text-fg-muted max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Tooltip({ content, position = 'top', children, className = '' }) {
  const [visible, setVisible] = useState(false);

  if (!content) return children;
  const posClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    'top-start': 'bottom-full left-0 mb-2',
    'top-end': 'bottom-full right-0 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    'bottom-start': 'top-full left-0 mt-2',
    'bottom-end': 'top-full right-0 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onMouseDownCapture={() => setVisible(false)}
      onClickCapture={() => setVisible(false)}
      onFocusCapture={(e) => {
        // Show on keyboard focus only (prevents sticky tooltip after mouse click)
        if (e.target?.matches?.(':focus-visible')) {
          setVisible(true);
        }
      }}
      onBlurCapture={() => setVisible(false)}
    >
      {children}
      <span
        role="tooltip"
        aria-hidden={!visible}
        className={cn(
          'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg transition-all duration-150 dark:bg-emerald-950 dark:border dark:border-emerald-700/60',
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95',
          posClasses[position] || posClasses.top
        )}
      >
        {content}
      </span>
    </span>
  );
}

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis-left');
  for (let i = left; i <= right; i += 1) pages.push(i);
  if (right < total - 1) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.total === 0) return null;
  const { page = 1, limit = 50, total = 0, totalPages = 1 } = meta;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/70">
      <p className="text-xs text-fg-muted text-center sm:text-left">
        Showing <span className="font-semibold text-fg">{start}</span>–
        <span className="font-semibold text-fg">{end}</span> of{' '}
        <span className="font-semibold text-fg">{total}</span> items
        <span className="hidden sm:inline text-fg-muted/80"> ({limit} per page)</span>
      </p>

      <nav aria-label="Pagination" className="flex items-center flex-wrap justify-center gap-1.5">
        <Tooltip content="Previous page">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-lg border border-border bg-surface text-xs font-medium text-fg hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
        </Tooltip>

        {pageNumbers.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="px-1.5 text-xs text-fg-muted select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 min-w-8 px-2 items-center justify-center rounded-lg text-xs font-semibold transition-colors cursor-pointer border',
                item === page
                  ? 'bg-emerald-800 border-emerald-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                  : 'bg-surface border-border text-fg hover:bg-surface-muted hover:border-emerald-500/40'
              )}
            >
              {item}
            </button>
          )
        )}

        <Tooltip content="Next page">
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-lg border border-border bg-surface text-xs font-medium text-fg hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </Tooltip>
      </nav>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  icon: Icon,
  danger = false,
  loading = false,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, loading, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={() => !loading && onClose()}
    >
      <div
        className="card-base w-full max-w-md p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon && (
              <div
                className={cn(
                  'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                  danger
                    ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div>
              <h3 className="font-display text-lg font-semibold text-fg leading-snug">{title}</h3>
              {description && <p className="text-sm text-fg-muted mt-1">{description}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-lg p-1 text-fg-muted hover:bg-surface-muted cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" disabled={loading} onClick={onClose} className="btn-secondary">
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 transition-colors',
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-800 hover:bg-emerald-700'
            )}
          >
            {loading && <Spinner size="sm" className="text-white" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
