import {
  Compass,
  Dices,
  Star,
} from "lucide-react";
import { Card } from "../Card/Card";
import "./EntertainmentCard.css";

type EntertainmentKind = "tarot" | "dice";

const content = {
  tarot: {
    label: "КАРТА ДНЯ",
    title: "Звезда",
    description: "Надежда и тихая уверенность.",
  },
  dice: {
    label: "СЛУЧАЙНЫЙ СОВЕТ",
    title: "Сделай паузу",
    description: "Иногда лучший следующий шаг — выдох.",
  },
} satisfies Record<EntertainmentKind, { label: string; title: string; description: string }>;

const icons = {
  tarot: Star,
  dice: Dices,
} satisfies Record<EntertainmentKind, typeof Star>;

export function EntertainmentCard({ kind }: { kind: EntertainmentKind }) {
  const Icon = icons[kind];
  const item = content[kind];

  return (
    <Card className={`entertainment-card entertainment-${kind}`}>
      <div className="entertainment-top">
        <span className="entertainment-icon"><Icon size={17} strokeWidth={1.7} /></span>
        <span className="entertainment-label">{item.label}</span>
        {kind === "tarot" && <Compass size={14} className="entertainment-sparkle" />}
      </div>
      {kind === "tarot" && (
        <div className="tarot-mark" aria-hidden="true">
          <span className="tarot-star"><Star size={25} strokeWidth={1.2} /></span>
          <span className="tarot-orbit" />
        </div>
      )}
      {kind === "dice" && (
        <div className="dice-mark" aria-hidden="true"><Dices size={34} strokeWidth={1.25} /></div>
      )}
      <div className="entertainment-copy">
        <h3>{item.title}</h3>
        <p>{item.description}</p>
      </div>
    </Card>
  );
}
