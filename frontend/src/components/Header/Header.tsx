import { ChevronDown, Menu, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getInitials } from "../../utils/profile";
import { formatHeaderDate } from "../../utils/calendar";
import "./Header.css";

type HeaderProps = {
  profileName: string | null;
  selectedDate: string;
  onEditProfile: () => void;
};

const navigation = [
  { href: "#top", label: "Мой день" },
  { href: "#calendar", label: "Календарь" },
  { href: "#habits", label: "Привычки" },
  { href: "#news", label: "Журнал" },
];

export function Header({ profileName, selectedDate, onEditProfile }: HeaderProps) {
  const displayName = profileName?.trim() || "Гость";
  const initials = profileName ? getInitials(profileName) : "?";
  const [activeHref, setActiveHref] = useState(() => window.location.hash || "#top");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateActiveLink = () => setActiveHref(window.location.hash || "#top");
    window.addEventListener("hashchange", updateActiveLink);
    return () => window.removeEventListener("hashchange", updateActiveLink);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !profileMenuRef.current?.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsProfileMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleNavigation = (href: string) => {
    setActiveHref(href);
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" aria-label="DayDesk — на главную" onClick={() => handleNavigation("#top")}>
          <span className="brand-mark">
            <Sparkles size={17} strokeWidth={1.8} />
          </span>
          <span className="brand-name">DayDesk</span>
          <span className="brand-divider" />
          <span className="brand-caption">личное пространство</span>
        </a>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={isMobileMenuOpen ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav
          id="primary-navigation"
          className={`main-nav${isMobileMenuOpen ? " is-open" : ""}`}
          aria-label="Основная навигация"
        >
          {navigation.map(({ href, label }) => (
            <a
              className={`nav-link${activeHref === href ? " is-active" : ""}`}
              href={href}
              key={href}
              aria-current={activeHref === href ? "page" : undefined}
              onClick={() => handleNavigation(href)}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="header-actions">
          <span className="header-date">{formatHeaderDate(selectedDate)}</span>
          <span className="header-action-divider" />
          <div className="header-profile" ref={profileMenuRef}>
            <button
              type="button"
              className="header-user"
              aria-label={`Открыть меню профиля ${displayName}`}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              onClick={() => setIsProfileMenuOpen((open) => !open)}
            >
              <span className="user-avatar">{initials}</span>
              <span className="user-name">{displayName}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
            {isProfileMenuOpen && (
              <div className="profile-dropdown" role="menu">
                <span className="profile-dropdown-name">{displayName}</span>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onEditProfile();
                  }}
                >
                  Настройки профиля
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
