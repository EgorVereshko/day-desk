import {
  INTEREST_CATEGORIES,
  type ProfileFormErrors,
  type ProfileInput,
} from "../types/profile";
import { isValidBirthDate } from "./profile";

const allowedInterests = new Set<string>(INTEREST_CATEGORIES);

export function validateProfileInput(input: ProfileInput): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const name = input.name.trim();

  if (name.length === 0) {
    errors.name = "Укажи своё имя.";
  } else if (name.length > 80) {
    errors.name = "Имя должно быть не длиннее 80 символов.";
  }

  if (!isValidBirthDate(input.birthDate)) {
    errors.birthDate = "Проверь дату рождения: она должна быть корректной и не из будущего.";
  }

  if (
    input.interests.some((interest) => !allowedInterests.has(interest)) ||
    new Set(input.interests).size !== input.interests.length
  ) {
    errors.interests = "Проверь выбранные интересы.";
  }

  return errors;
}
