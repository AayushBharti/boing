/**
 * Boing mark geometry (DESIGN.md §3): a 21-unit blue rounded square holding a white ball squashed onto its floor. The
 * squash is the brand. Units are SVG user units.
 */
export const MARK = { size: 21, radius: 6 } as const;
export const BALL = { cx: 10.5, cy: 12.2, rx: 5.4, ry: 3.8 } as const;
/**
 * Brand colours as hex, for SVG fills, OG cards and the viewport themeColor. They mirror the app/globals.css @theme
 * tokens: `blue` = --color-blue, `blueOnDark` = --color-blue-hot (the mark's square on dark backgrounds), `inkDeep` =
 * --color-ink-deep. Change both together.
 */
export const BRAND = { blue: '#1f5bff', blueOnDark: '#3d7bff', ball: '#ffffff', inkDeep: '#050a17' } as const;
