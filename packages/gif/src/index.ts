/**
 * The package entry point: `gif` puts GIF behind `@sdxc/image`'s codec contract, for a registry or
 * a format picked at run time. Each function is its own entry point, `decodeAnimation` and
 * `encodeAnimation` among them, which loads only what that one needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { GIF } from "./gif.js";

export { gif } from "./codec.js";
