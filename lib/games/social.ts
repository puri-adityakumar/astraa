import { z } from "zod";

import { normalizeHandle, PLATFORMS, type Social } from "./leaderboard";

export const MAX_PHOTO_LENGTH = 8192;

const fields = z.strictObject({
  platform: z.enum(PLATFORMS),
  handle: z.string().max(64),
});

function normalize(social: Social, ctx: z.RefinementCtx): Social {
  const handle = normalizeHandle(social.platform, social.handle);
  if (handle) return { ...social, handle };
  ctx.addIssue({ code: "custom", message: "Invalid social handle" });
  return z.NEVER;
}

export const socialSchema = fields.transform(normalize);
export const storedSocial = fields.extend({
  photo: z.string().max(MAX_PHOTO_LENGTH).base64().optional().catch(undefined),
}).transform(normalize);
