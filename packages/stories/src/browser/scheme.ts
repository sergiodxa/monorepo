/**
 * Keeps a story's page in one color scheme. In Safari the iframe's scheme reaches the page's
 * `prefers-color-scheme` while `light-dark()` and system colors keep the system's, so a page
 * that supports both schemes would mix them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The scheme the page is shown in, as its media queries see it. */
const DARK = "(prefers-color-scheme: dark)";

/**
 * Pins the page to the scheme its media queries report, now and whenever that changes. A page
 * that supports a single scheme keeps it, as it would in the app.
 */
export function followScheme(): void {
	let query = window.matchMedia(DARK);
	pinScheme(query.matches);
	query.addEventListener("change", () => pinScheme(query.matches));
}

/** Reads the page's own declaration first, without the scheme an earlier call pinned. */
function pinScheme(isDark: boolean): void {
	let { style } = document.documentElement;
	style.removeProperty("color-scheme");
	if (supportsBoth()) style.setProperty("color-scheme", isDark ? "dark" : "light", "important");
}

/** Whether the page declares both schemes, in its styles or else in its `<meta>` tag. */
function supportsBoth(): boolean {
	let declared = getComputedStyle(document.documentElement).colorScheme;
	if (declared === "normal") {
		let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
		declared = meta?.content ?? "";
	}
	return declared.includes("light") && declared.includes("dark");
}
