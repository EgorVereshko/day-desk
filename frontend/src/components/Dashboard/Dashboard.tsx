import "./Dashboard.css";
import { CalendarCard } from "../CalendarCard/CalendarCard";
import { EntertainmentCard } from "../EntertainmentCard/EntertainmentCard";
import { HabitsCard } from "../HabitsCard/HabitsCard";
import { NewsCard } from "../NewsCard/NewsCard";
import { ProfileCard } from "../ProfileCard/ProfileCard";
import type { Profile } from "../../types/profile";

type DashboardProps = {
  profile: Profile | null;
  onEditProfile: () => void;
};

export function Dashboard({ profile, onEditProfile }: DashboardProps) {
  return (
    <main className="dashboard" id="top">
      <section className="welcome-row" aria-labelledby="welcome-title">
        <div>
          <p className="welcome-date">ЧЕТВЕРГ, 10 ДЕКАБРЯ</p>
          <h1 id="welcome-title">
            Добрый день, {profile?.name.trim().split(/\s+/)[0] ?? "друг"} <span>☀</span>
          </h1>
          <p className="welcome-note">Пусть сегодня найдётся время и для важного, и для себя.</p>
        </div>
        <div className="weather-note">
          <span className="weather-icon">☼</span>
          <span><strong>−2°</strong><small>Петербург</small></span>
        </div>
      </section>

      <div className="dashboard-grid">
        <ProfileCard profile={profile} onEdit={onEditProfile} />
        <CalendarCard />
        <HabitsCard />

        <NewsCard />
        <section className="entertainment-area" aria-labelledby="inspiration-title">
          <div className="entertainment-heading">
            <div>
              <p className="section-kicker">НЕМНОГО ВДОХНОВЕНИЯ</p>
              <h2 id="inspiration-title">Для настроения</h2>
            </div>
            <span className="sparkle-divider" aria-hidden="true">✳</span>
          </div>
          <div className="entertainment-grid">
            <EntertainmentCard kind="horoscope" />
            <EntertainmentCard kind="intention" />
            <EntertainmentCard kind="tarot" />
            <EntertainmentCard kind="dice" />
          </div>
        </section>
      </div>

      <footer className="page-footer">
        <span>Свет — твоё пространство в своём ритме</span>
        <span className="footer-sparkle">✳</span>
      </footer>
    </main>
  );
}
