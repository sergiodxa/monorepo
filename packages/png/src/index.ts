/**
 * The package entry point: `png` puts PNG behind `@sdxc/image`'s codec contract, for a
 * registry or a format picked at run time. Each of its functions is also its own entry point
 * (`@sdxc/png/decode`, `/encode`, `/probe`, `/sniff`), which loads only what that one needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { PNG } from "./png.js";

export { png } from "./codec.js";
