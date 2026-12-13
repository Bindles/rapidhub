/**
 * Discord renders message content and embed descriptions as markdown, but it
 * shows titles and footers as plain text. User handles are not trusted, so
 * fold line breaks everywhere and escape markdown only where it is parsed.
 */

/** Fold every line break and tab, and drop right-to-left overrides. */
export function plainDiscordText(value: string): string {
  return value
    .replace(/[\r\n\t\u000B\u000C\u0085\u2028\u2029]+/g, " ")
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, "")
    .trim();
}

/** Fold line breaks, then escape the characters that can change markdown layout. */
export function escapeDiscordText(value: string): string {
  return plainDiscordText(value).replace(/([*_~`|\\>\[\]])/g, "\\$1");
}
