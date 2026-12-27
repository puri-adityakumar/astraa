import { describe, expect, it } from "vitest";

import { socialSchema, storedSocial } from "./social";

describe("Arcade social handles", () => {
  it("keeps the handle when a stored image is damaged", () => {
    const social = { platform: "x", handle: "player" };
    expect(storedSocial.parse({ ...social, photo: "invalid!" })).toEqual(social);
  });

  it.each([
    ["x", "@A", "a"],
    ["x", " @Space_Cadet1234 ", "space_cadet1234"],
    ["instagram", "Star.Dust_2", "star.dust_2"],
    ["instagram", `@${"a".repeat(30)}`, "a".repeat(30)],
  ])("normalizes %s handles with or without @", (platform, handle, expected) => {
    expect(socialSchema.parse({ platform, handle })).toEqual({ platform, handle: expected });
  });

  it.each([
    null, "username", {},
    { platform: "other", handle: "user" },
    { platform: "x", handle: "a".repeat(16) },
    { platform: "x", handle: "user.name" },
    { platform: "x", handle: "user", photo: "forged" },
    { platform: "instagram", handle: "a".repeat(31) },
    { platform: "instagram", handle: ".name" },
    { platform: "instagram", handle: "name." },
    { platform: "instagram", handle: "a..b" },
    ...["", "@", "@@user", "A B", "a\nb", "K", "../user", "x?query", "https://x.com/me"]
      .flatMap((handle) => ["x", "instagram"].map((platform) => ({ platform, handle }))),
  ])("rejects malformed or ambiguous input: %j", (value) => {
    expect(socialSchema.safeParse(value).success).toBe(false);
  });
});
