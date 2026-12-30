const STORAGE_KEY = 'csm_volunteer_last_roll';

export function getSavedRoll(): string | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val && val.trim().length > 0 ? val.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export function saveRoll(rollNumber: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, rollNumber.trim().toUpperCase());
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearSavedRoll(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
