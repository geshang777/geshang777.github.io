import React from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { EyeTracker } from './EyeTracker';

interface NavbarProps {
  theme: 'dark' | 'light';
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { id: 'biography', label: 'Biography' },
  { id: 'publications', label: 'Publications' },
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'honors', label: 'Honors' },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  activeSection,
  onNavigate,
  onToggleTheme,
}) => {
  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto mx-auto inline-flex h-11 items-center gap-1 sm:gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--background)]/82 px-2 shadow-[0_8px_28px_rgba(0,0,0,0.22)] backdrop-blur-md transition-colors left-1/2 relative -translate-x-1/2"
      >
        <EyeTracker
          theme={theme}
          onReturnHome={() => onNavigate('top')}
          size={28}
          follow={56}
          bounce={30}
          eyeScale={1.4}
        />

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border-strong)]" />

        <div className="flex items-center gap-0.5 sm:gap-1">
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative rounded-full px-3 sm:px-3.5 py-1.5 text-[12.5px] sm:text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-[var(--secondary)] border border-[var(--border)] -z-10"
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-[var(--border-strong)]" />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>
      </nav>
    </header>
  );
};
