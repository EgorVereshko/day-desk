import "./Dashboard.css";
import { CalendarCard } from "../CalendarCard/CalendarCard";
import { DailyAffirmationCard } from "../DailyAffirmationCard/DailyAffirmationCard";
import { EntertainmentCard } from "../EntertainmentCard/EntertainmentCard";
import { HabitsCard } from "../HabitsCard/HabitsCard";
import { HoroscopeCard } from "../HoroscopeCard/HoroscopeCard";
import { NewsCard } from "../NewsCard/NewsCard";
import { ProfileCard } from "../ProfileCard/ProfileCard";
import type { Profile } from "../../types/profile";
import { formatWelcomeDate } from "../../utils/calendar";

type DashboardProps = {
  profile: Profile | null;
  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
  onEditProfile: () => void;
};

export function Dashboard({
  profile,
  selectedDate,
  onSelectedDateChange,
  onEditProfile,
}: DashboardProps) {
  return (
    <main className="dashboard" id="top">
      <section className="welcome-row" aria-labelledby="welcome-title">
        <div>
          <p className="welcome-date">{formatWelcomeDate(selectedDate)}</p>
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
        <CalendarCard selectedDate={selectedDate} onSelectedDateChange={onSelectedDateChange} />
        <HabitsCard selectedDate={selectedDate} />

        <NewsCard interests={profile?.interests ?? []} />
        <section className="entertainment-area" aria-labelledby="inspiration-title">
          <div className="entertainment-heading">
            <div>
              <p className="section-kicker">НЕМНОГО ВДОХНОВЕНИЯ</p>
              <h2 id="inspiration-title">Для настроения</h2>
            </div>
            <span className="sparkle-divider" aria-hidden="true">✳</span>
          </div>
          <div className="entertainment-grid">
            <HoroscopeCard
              profile={profile}
              selectedDate={selectedDate}
              onEditProfile={onEditProfile}
            />
            <DailyAffirmationCard selectedDate={selectedDate} />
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
