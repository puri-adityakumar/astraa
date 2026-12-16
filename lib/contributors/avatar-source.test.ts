import { describe, expect, it } from "vitest";
import { contributorAvatarSource } from "./avatar-source";

describe("contributorAvatarSource", () => {
  it.each([
    "https://github.com/sample-account.png",
    "https://avatars.githubusercontent.com/u/123?v=4",
  ])("preserves a supported avatar source: %s", (source) => {
    expect(contributorAvatarSource(source)).toBe(source);
  });

  it.each([
    undefined,
    null,
    "",
    "/avatar.png",
    "not a URL",
    "data:image/png;base64,abc",
    "http://avatars.githubusercontent.com/u/123",
    "https://avatars.githubusercontent.com.example.org/u/123",
    "https://example.org/avatar.png",
    "https://github.com@example.org/avatar.png",
    "https://example.org@github.com/avatar.png",
    "https://github.com:8443/avatar.png",
  ])("leaves %s to the fallback without making an image request", (source) => {
    expect(contributorAvatarSource(source)).toBeUndefined();
  });
});
