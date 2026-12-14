/**
 * The package entry point: `webp` puts WebP behind the `@sdxc/image` codec contract, for a
 * registry or a format picked at run time. Each of its functions is also its own entry point
 * (`@sdxc/webp/decode`, `/encode`, `/probe`, `/sniff`), which loads only what that one needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { WebP } from "./webp.js";

export { webp } from "./codec.js";
