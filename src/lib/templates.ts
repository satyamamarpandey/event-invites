import { createInviteData, type InviteData } from "@shared/model";
import type { TemplateDef } from "@/templates/types";

export function dataFromTemplate(t: TemplateDef): InviteData {
  return createInviteData(t.occasion, t.look);
}

/** Apply a template's look (palette, fonts, opener, effect) without touching content. */
export function applyLook(d: InviteData, t: TemplateDef): InviteData {
  const l = t.look;
  return { ...d, palette: { ...l.palette }, headingFont: l.headingFont, bodyFont: l.bodyFont, scriptFont: l.scriptFont, opener: l.opener, effect: l.effect };
}
