/**
 * The app's brand color as a plain CSS value, for the places a stylesheet's custom property
 * does not reach: a canvas reads `oklch(…)` and has no element to resolve `var()` against.
 * The palette's own tests hold it equal to the brand scale in `resources/css/colors.css`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Step 500 of the brand scale, the one that stands out on both the light and the dark page. */
export const BRAND_COLOR = "oklch(0.62 0.133 162)";
