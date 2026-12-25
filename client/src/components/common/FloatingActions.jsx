import { useDispatch, useSelector } from 'react-redux';
import { Moon, Sun } from 'lucide-react';
import { toggleTheme } from '../../store/slices/uiSlice.js';
import NotificationDropdown from '../notifications/NotificationDropdown.jsx';
import { Tooltip } from './UI.jsx';

export default function FloatingActions() {
  const dispatch = useDispatch();
  const { user, isAuthenticated, initialized } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.ui.theme);

  return (
    <div
      aria-label="Quick actions"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-center gap-2 rounded-full border border-border bg-surface/90 p-1.5 shadow-xl backdrop-blur-md"
    >
      {initialized && isAuthenticated && Boolean(user) && (
        <NotificationDropdown
          placement="up"
          buttonClassName="h-10 w-10 sm:h-11 sm:w-11 !border-transparent !bg-surface-muted/70 hover:!bg-emerald-50 dark:hover:!bg-emerald-950/60"
        />
      )}

      <Tooltip
        content={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        position="left"
      >
        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          aria-label="Toggle color theme"
          className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-surface-muted/70 text-fg-muted hover:text-fg hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-all cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-800" />
          )}
        </button>
      </Tooltip>
    </div>
  );
}
