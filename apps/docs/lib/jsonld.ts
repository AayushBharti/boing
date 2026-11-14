/** JSON-LD as a string safe to inline in a `<script>` tag: `<` is escaped so a value can never close the tag. */
export function jsonLdHtml(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
