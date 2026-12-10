import { NavLink } from 'react-router-dom';

/** 24px line icons in the sticker style: thick ink strokes, square joins. */
const ICONS: Record<string, React.ReactNode> = {
  zoo: <path d="M4 20V10l8-6 8 6v10H4Zm6 0v-6h4v6" />,
  adopt: <path d="M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11Zm-3 10 2 2 4-4" />,
  arena: <path d="M5 19 19 5M14 5h5v5M5 5l5 5m4 4 5 5M5 14v5h5" />,
  season: <path d="M7 4h10v5a5 5 0 0 1-10 0V4Zm-3 1h3v3a3 3 0 0 1-3-3Zm16 0h-3v3a3 3 0 0 0 3-3ZM12 14v4m-4 2h8" />,
  graveyard: <path d="M6 20V9a6 6 0 0 1 12 0v11H6Zm6-12v6m-3-3h6M3 20h18" />,
};

const TABS = [
  { to: '/zoo', label: 'Zoo', icon: 'zoo' },
  { to: '/adopt', label: 'Adopt', icon: 'adopt' },
  { to: '/arena', label: 'Arena', icon: 'arena' },
  { to: '/season', label: 'Season', icon: 'season' },
  { to: '/graveyard', label: 'Ghosts', icon: 'graveyard' },
];

/** A floating pill dock on phones, where a thumb can reach it, clear of the home indicator. Hidden on wider screens. */
export function TabBar() {
  return (
    <nav aria-label="Main" className="tabbar">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} className={({ isActive }) => `tabbar__tab${isActive ? ' is-active' : ''}`}>
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {ICONS[t.icon]}
          </svg>
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
