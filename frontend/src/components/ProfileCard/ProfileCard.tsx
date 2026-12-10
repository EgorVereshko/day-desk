import { ArrowUpRight, MoreHorizontal, Pencil, Sparkles } from "lucide-react";
import type { Profile } from "../../types/profile";
import {
  calculateAge,
  formatAge,
  formatBirthDate,
  getInitials,
  getZodiacSign,
} from "../../utils/profile";
import { Card } from "../Card/Card";
import "./ProfileCard.css";

type ProfileCardProps = {
  profile: Profile | null;
  onEdit: () => void;
};

export function ProfileCard({ profile, onEdit }: ProfileCardProps) {
  const age = profile ? calculateAge(profile.birthDate) : null;
  const zodiac = profile ? getZodiacSign(profile.birthDate) : null;

  return (
    <Card className="profile-card" id="profile" aria-label="Профиль пользователя">
      <div className="card-overline">
        <span className="profile-label"><span className="status-dot" /> МОЁ ПРОСТРАНСТВО</span>
        <MoreHorizontal size={19} aria-hidden="true" />
      </div>

      <div className="profile-person">
        <div className="profile-avatar">
          <span>{profile ? getInitials(profile.name) : "?"}</span>
          <Sparkles size={15} className="avatar-sparkle" aria-hidden="true" />
        </div>
        <div className="profile-person-copy">
          <p className="profile-greeting">{profile ? "Рада видеть тебя," : "Добро пожаловать,"}</p>
          <h2>{profile?.name ?? "Твоё пространство"}</h2>
        </div>
      </div>

      {profile && age !== null && zodiac ? (
        <>
          <div className="profile-details">
            <div className="profile-birth">
              <span className="profile-detail-label">ДАТА РОЖДЕНИЯ</span>
              <strong>{formatBirthDate(profile.birthDate)}</strong>
            </div>
            <div className="profile-astrology">
              <span className="profile-age">{formatAge(age)}</span>
              <span className="profile-zodiac">
                <span aria-hidden="true">{zodiac.symbol}</span>
                {zodiac.name}
              </span>
            </div>
          </div>

          <div className="profile-interests">
            <span className="profile-detail-label">ИНТЕРЕСЫ</span>
            {profile.interests.length > 0 ? (
              <div className="profile-interest-list">
                {profile.interests.map((interest) => (
                  <span className="profile-interest" key={interest}>{interest}</span>
                ))}
              </div>
            ) : (
              <span className="profile-empty-interests">Пока не выбраны</span>
            )}
          </div>
        </>
      ) : (
        <p className="profile-empty-note">
          Добавь имя, дату рождения и интересы, чтобы настроить пространство для себя.
        </p>
      )}

      <div className="profile-card-footer">
        <button className="profile-edit-button" type="button" onClick={onEdit}>
          <Pencil size={14} />
          {profile ? "Редактировать профиль" : "Заполнить профиль"}
        </button>
        <ArrowUpRight size={17} className="profile-arrow" aria-hidden="true" />
      </div>
    </Card>
  );
}
