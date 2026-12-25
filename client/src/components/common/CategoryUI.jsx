import { Check } from 'lucide-react';
import { normalizeHex, useCategories } from '../../hooks/useCategories.js';
import { cn } from '../../utils/formatters.js';

export function CategoryBadge({ name, color, className = '' }) {
  const { getCategoryColor } = useCategories();
  if (!name) return null;
  const hex = normalizeHex(color || getCategoryColor(name));

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        className
      )}
      style={{
        backgroundColor: `${hex}1A`,
        borderColor: `${hex}55`,
        color: hex,
      }}
    >
      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: hex }} />
      <span>{name}</span>
    </span>
  );
}

export function CategoryMultiSelect({ selected = [], onChange, max = 10 }) {
  const { communityCategories, categories, isLoading } = useCategories();
  // Show all community-scoped categories plus any already-selected legacy values
  const options = (() => {
    const list = communityCategories.length > 0 ? [...communityCategories] : [...categories];
    const seen = new Set(list.map((c) => c.name.toLowerCase()));
    selected.forEach((name) => {
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push({ name, color: '#475569', scope: 'CUSTOM' });
      }
    });
    return list;
  })();

  const toggle = (name) => {
    const exists = selected.some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists) {
      onChange(selected.filter((s) => s.toLowerCase() !== name.toLowerCase()));
    } else if (selected.length < max) {
      onChange([...selected, name]);
    }
  };

  if (isLoading && options.length === 0) {
    return <p className="text-xs text-fg-muted py-2">Loading categories...</p>;
  }

  return (
    <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface-muted/40 p-2.5">
      {options.map((cat) => {
        const hex = normalizeHex(cat.color);
        const active = selected.some((s) => s.toLowerCase() === cat.name.toLowerCase());
        return (
          <button
            key={cat.name}
            type="button"
            onClick={() => toggle(cat.name)}
            aria-pressed={active}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer',
              active ? 'shadow-sm ring-1 ring-offset-1 dark:ring-offset-surface' : 'opacity-75 hover:opacity-100'
            )}
            style={
              active
                ? {
                    backgroundColor: hex,
                    borderColor: hex,
                    color: '#ffffff',
                    ['--tw-ring-color']: hex,
                  }
                : {
                    backgroundColor: `${hex}14`,
                    borderColor: `${hex}4D`,
                    color: hex,
                  }
            }
          >
            {active ? (
              <Check className="h-3 w-3 shrink-0" />
            ) : (
              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: hex }} />
            )}
            <span>{cat.name}</span>
          </button>
        );
      })}
    </div>
  );
}
