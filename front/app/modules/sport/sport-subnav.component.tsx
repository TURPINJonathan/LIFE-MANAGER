import { NavLink } from 'react-router';

import { APP_ROUTE } from '@constants';
import { cn } from '@utils';

const LINKS = [
  { to: APP_ROUTE.sport, label: 'Vue d’ensemble', end: true },
  { to: APP_ROUTE.sportBody, label: 'Corps', end: false },
  { to: APP_ROUTE.sportRun, label: 'Course', end: false },
  { to: APP_ROUTE.sportStrength, label: 'Muscu', end: false },
] as const;

export function SportSubnav() {
  return (
    <nav className="flex gap-1 overflow-x-auto pb-1">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            cn(
              'shrink-0 rounded-control px-3 py-1.5 text-control font-medium transition-colors',
              isActive ? 'bg-accent text-white' : 'bg-elevated text-fg-secondary hover:text-fg-primary',
            )
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
