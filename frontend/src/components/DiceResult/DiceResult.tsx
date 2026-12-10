import type { DiceRoll } from "../../types/entertainment";
import { formatActionDateTime } from "../../utils/entertainment";
import "./DiceResult.css";

type DiceResultProps = {
  roll: DiceRoll | null;
  isRolling: boolean;
};

const pipPositions: Record<number, string[]> = {
  1: ["center"],
  2: ["top-left", "bottom-right"],
  3: ["top-left", "center", "bottom-right"],
  4: ["top-left", "top-right", "bottom-left", "bottom-right"],
  5: ["top-left", "top-right", "center", "bottom-left", "bottom-right"],
  6: ["top-left", "middle-left", "bottom-left", "top-right", "middle-right", "bottom-right"],
};

export function DiceResult({ roll, isRolling }: DiceResultProps) {
  const positions = roll ? pipPositions[roll.result] ?? [] : [];

  return (
    <div
      className={`dice-result-face${isRolling ? " is-rolling" : ""}`}
      role="img"
      aria-label={roll ? `На кубике выпало ${roll.result}` : "Кубик ещё не брошен"}
      aria-busy={isRolling}
    >
      {positions.map((position) => (
        <span className={`dice-pip dice-pip-${position}`} key={position} />
      ))}
      {roll && (
        <time className="dice-result-time" dateTime={roll.createdAt}>
          {formatActionDateTime(roll.createdAt)}
        </time>
      )}
    </div>
  );
}
