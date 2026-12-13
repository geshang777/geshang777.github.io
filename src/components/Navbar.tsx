import React from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Briefcase,
  GraduationCap,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { EyeTracker } from './EyeTracker';

interface NavbarProps {
  theme: 'dark' | 'light';
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { id: 'biography', label: 'Biography', Icon: User },
  { id: 'publications', label: 'Publications', Icon: BookOpen },
  { id: 'experience', label: 'Experience', Icon: Briefcase },
  { id: 'education', label: 'Education', Icon: GraduationCap },
  { id: 'honors', label: 'Honors', Icon: Award },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  activeSection,
  onNavigate,
  onToggleTheme,
}) => {
  return (
    <header className="fixed top-4 inset-x-0 z-50 px-3 sm:px-4 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto relative left-1/2 -translate-x-1/2 inline-flex max-w-[calc(100vw-1.5rem)] h-11 items-center gap-0.5 sm:gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--background)]/82 px-1.5 sm:px-2 shadow-[0_8px_28px_rgba(0,0,0,0.22)] backdrop-blur-md transition-colors"
      >
        <EyeTracker
          theme={theme}
          onReturnHome={() => onNavigate('top')}
          size={28}
          follow={56}
          bounce={30}
          eyeScale={1.4}
        />

        <span aria-hidden="true" className="mx-0.5 sm:mx-1 h-4 w-px bg-[var(--border-strong)] shrink-0" />

        <div className="flex items-center gap-0.5 sm:gap-1">
          {NAV_LINKS.map(({ id, label, Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-label={label}
                title={label}
                className={`relative inline-flex h-8 w-8 sm:h-auto sm:w-auto items-center justify-center rounded-full sm:px-3.5 sm:py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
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
                <Icon className="h-[15px] w-[15px] sm:hidden" strokeWidth={1.9} aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-0.5 sm:mx-1 h-4 w-px bg-[var(--border-strong)] shrink-0" />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer shrink-0"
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
