/**
 * The package entrypoint: `confetti()` throws one burst, over the whole page or out of one
 * element, and `defineShape` types a custom piece. It works in any page, with or without a
 * component library; the `remix/component` version lives in `@sdxc/confetti/ui`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { ConfettiOptions, Flight, Point } from "./confetti.js";

export type { Shape, ShapeName } from "./shapes.js";

export { confetti, MAX_COUNT } from "./confetti.js";

export { defineShape } from "./shapes.js";
