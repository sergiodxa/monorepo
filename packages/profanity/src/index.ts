/**
 * Public entry point: the filter that finds and masks words. Word lists live in their own entry
 * points, one per language, so a bundle carries only the languages it reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { WordList } from "./filter.js";

export { createProfanityFilter, ProfanityFilter } from "./filter.js";
