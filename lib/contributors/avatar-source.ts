export function contributorAvatarSource(source?: string | null): string | undefined {
  if (!source) return undefined;

  try {
    const url = new URL(source);
    if (
      url.protocol === "https:" &&
      (url.hostname === "github.com" || url.hostname === "avatars.githubusercontent.com") &&
      !url.username && !url.password && !url.port
    ) {
      return url.href;
    }
  } catch {
    return undefined;
  }

  return undefined;
}
