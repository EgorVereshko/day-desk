import { ArrowUpRight, Check, MoreHorizontal, Sparkles } from "lucide-react";
import { profile } from "../../data/dashboard";
import { Card } from "../Card/Card";
import "./ProfileCard.css";

export function ProfileCard() {
  return (
    <Card className="profile-card" id="profile" aria-label="Профиль пользователя">
      <div className="card-overline">
        <span className="profile-label"><span className="status-dot" /> МОЁ ПРОСТРАНСТВО</span>
        <MoreHorizontal size={19} aria-hidden="true" />
      </div>

      <div className="profile-person">
        <div className="profile-avatar">
          <span>{profile.initials}</span>
          <Sparkles size={15} className="avatar-sparkle" aria-hidden="true" />
        </div>
        <div>
          <p className="profile-greeting">Рада видеть тебя,</p>
          <h2>{profile.name}</h2>
        </div>
      </div>

      <p className="profile-note">«{profile.note}»</p>

      <div className="profile-stats">
        <div>
          <span className="stat-label">ТВОЙ РИТМ</span>
          <strong><Check size={14} /> {profile.streak}</strong>
        </div>
        <span className="stat-divider" />
        <div>
          <span className="stat-label">ФОКУС НЕДЕЛИ</span>
          <strong>{profile.focus}</strong>
        </div>
        <ArrowUpRight size={17} className="profile-arrow" aria-hidden="true" />
      </div>
    </Card>
  );
}
