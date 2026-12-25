import { cn } from '../../utils/formatters.js';

export default function StatCard({ icon: Icon, label, value, subtitle, accent = 'emerald' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    orange: 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
    blue: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    red: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  };

  return (
    <div className="card-base p-5 flex items-start justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">{label}</p>
        <p className="font-display text-2xl font-bold text-fg">{value}</p>
        {subtitle && <p className="text-xs text-fg-muted truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={cn('h-11 w-11 rounded-2xl flex items-center justify-center shrink-0', tones[accent] || tones.emerald)}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
