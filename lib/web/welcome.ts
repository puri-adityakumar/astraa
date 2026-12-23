const MARKER = "astraa:welcome:2.0";

export function welcomeEnabled(version: string, preview: boolean): boolean {
  return version === "2.0.0" || preview;
}

export async function claimWelcome(eligible: () => boolean): Promise<boolean> {
  function claim(): boolean {
    if (!eligible() || localStorage.getItem(MARKER) !== null) return false;
    localStorage.setItem(MARKER, "seen");
    return true;
  }

  try {
    return navigator.locks ? await navigator.locks.request(MARKER, claim) : claim();
  } catch {
    return false;
  }
}
