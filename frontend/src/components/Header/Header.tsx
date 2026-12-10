import { Bell, ChevronDown, Sparkles } from "lucide-react";
import { getInitials } from "../../utils/profile";
import { formatHeaderDate } from "../../utils/calendar";
import "./Header.css";

type HeaderProps = {
  profileName: string | null;
  selectedDate: string;
};

export function Header({ profileName, selectedDate }: HeaderProps) {
  const displayName = profileName?.trim() || "Гость";
  const initials = profileName ? getInitials(profileName) : "?";

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" aria-label="Свет — на главную">
          <span className="brand-mark">
            <Sparkles size={17} strokeWidth={1.8} />
          </span>
          <span className="brand-name">свет</span>
          <span className="brand-divider" />
          <span className="brand-caption">личное пространство</span>
        </a>

        <nav className="main-nav" aria-label="Основная навигация">
          <a className="nav-link is-active" href="#top">Мой день</a>
          <a className="nav-link" href="#calendar">Календарь</a>
          <a className="nav-link" href="#habits">Привычки</a>
          <a className="nav-link" href="#news">Журнал</a>
        </nav>

        <div className="header-actions">
          <span className="header-date">{formatHeaderDate(selectedDate)}</span>
          <span className="header-action-divider" />
          <span className="notification-mark" aria-label="Уведомления">
            <Bell size={18} strokeWidth={1.7} />
            <span />
          </span>
          <div className="header-user" aria-label={`Профиль ${displayName}`}>
            <span className="user-avatar">{initials}</span>
            <span className="user-name">{displayName}</span>
            <ChevronDown size={14} />
          </div>
        </div>
      </div>
    </header>
  );
}
