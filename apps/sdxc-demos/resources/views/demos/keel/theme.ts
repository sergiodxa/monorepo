/**
 * Keel's colours, faces and surfaces, apart from the page so a single band can be drawn in
 * them: a sea green over slate, system grotesks, square corners and hairlines for shadows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Keel's brand ramp: a sea green at hue 168, on the site's lightness steps. */
const BRAND = [
	"oklch(0.985 0.014 168)",
	"oklch(0.955 0.034 168)",
	"oklch(0.9 0.07 168)",
	"oklch(0.82 0.115 168)",
	"oklch(0.73 0.14 168)",
	"oklch(0.62 0.135 168)",
	"oklch(0.52 0.115 168)",
	"oklch(0.43 0.095 168)",
	"oklch(0.33 0.074 168)",
	"oklch(0.245 0.055 168)",
	"oklch(0.165 0.038 168)",
] as const;

/** Slate neutrals with barely any chroma, so the page reads as ink on paper and the green is the only colour. */
const NEUTRAL = [
	"oklch(0.988 0.0015 250)",
	"oklch(0.96 0.003 250)",
	"oklch(0.91 0.005 250)",
	"oklch(0.82 0.008 250)",
	"oklch(0.71 0.011 250)",
	"oklch(0.6 0.013 250)",
	"oklch(0.5 0.014 250)",
	"oklch(0.41 0.014 250)",
	"oklch(0.31 0.012 250)",
	"oklch(0.22 0.01 250)",
	"oklch(0.15 0.008 250)",
] as const;

/** A grotesk stack: the reader's system grotesk where neither named face is installed. */
const SANS = "Geist, Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

/** A mono stack for eyebrows, figures, code and product identifiers. */
const MONO = "'Geist Mono', 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

/**
 * Square 6px CTAs, 8px surfaces, hairlines where other demos draw shadows, a tightly
 * tracked grotesk display and mono uppercase eyebrows. Shadows are rings of the hairline,
 * so the same line separates surfaces in light and in dark.
 */
const TOKENS = {
	"--ui-font-sans": SANS,
	"--ui-font-display": SANS,
	"--ui-font-mono": MONO,
	"--ui-landing-cta-radius": "6px",
	"--ui-landing-cta-weight": "500",
	"--ui-landing-display-weight": "600",
	"--ui-landing-display-tracking": "-0.045em",
	"--ui-landing-display-max": "4.5rem",
	"--ui-landing-chapter-tracking": "-0.035em",
	"--ui-landing-radius-surface": "8px",
	"--ui-landing-card-radius-outer": "8px",
	"--ui-landing-radius-frame": "8px",
	"--ui-landing-band-radius": "12px",
	"--ui-landing-plan-radius": "8px",
	"--ui-landing-hairline": "color-mix(in oklch, var(--ui-neutral-fg-emphasis) 11%, transparent)",
	"--ui-shadow-surface": "0 0 0 1px var(--ui-landing-hairline)",
	"--ui-shadow-stage": "0 0 0 1px var(--ui-landing-hairline)",
	"--ui-shadow-control": "0 0 0 1px var(--ui-landing-hairline)",
	"--ui-shadow-float": "0 0 0 1px var(--ui-landing-hairline), 0 16px 32px -16px rgb(0 0 0 / 0.3)",
	"--ui-landing-eyebrow-font": "var(--ui-font-mono)",
	"--ui-landing-eyebrow-weight": "500",
	"--ui-landing-eyebrow-transform": "uppercase",
	"--ui-landing-eyebrow-tracking": "0.08em",
	"--ui-landing-eyebrow-color":
		"color-mix(in oklch, var(--ui-brand-fg) 80%, var(--ui-brand-fg-emphasis))",
} as const;

/** What Keel's page, its card and any part of it drawn alone are themed with. */
export const KEEL_THEME = { brand: BRAND, neutral: NEUTRAL, tokens: TOKENS } as const;
