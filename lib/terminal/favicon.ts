import type { TermTheme } from "./cookies";
import { resolveScheme } from "./themes";

export const FOLDOUT_MARK_PATH =
  "M4 0H6V2H7V3H8V5H9V7H10V13H9V14H8V15H7V16H6V17H5V18H4V19H3V20H2V21H1V22H0V7" +
  "H1V5H2V3H3V2H4ZM4 5H6V7H8V9H2V7H4Z" +
  "M5 20V19H6V18H7V17H8V16H9V15H10V16H11V17H13V15H12V14H11V13H12V12H13V13H14V14" +
  "H15V15H17V13H16V12H15V11H14V10H15V9H16V10H17V11H19V9H18V8H17V7H18V6H19V5H21" +
  "V6H22V7H23V8H24V9H25V10H26V11H27V12H26V13H25V14H24V15H23V16H22V17H21V18H20" +
  "V19H19V20Z" +
  "M2 22H20V21H23V20H28V21H30V22H31V23H32V24H26V25H25V27H26V28H32V29H31V30H30" +
  "V31H28V32H23V31H20V30H2V29H1V28H0V24H1V23H2Z M4 24H6V25H7V27H6V28H4V27H3V25" +
  "H4Z";

export function terminalFavicon(theme: TermTheme, prefersDark: boolean): string {
  const { bg, accent } = resolveScheme(theme, prefersDark).colors;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">' +
    `<rect width="40" height="40" rx="8" fill="${bg}"/>` +
    `<path transform="translate(4 4)" fill="${accent}" fill-rule="evenodd" ` +
    `d="${FOLDOUT_MARK_PATH}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
