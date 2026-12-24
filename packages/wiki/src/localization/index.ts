/**
 * The languages the wiki ships with, and what defines another. They live behind their own entry point so
 * a wiki bundles only the languages it imports.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { localization } from "./define.js";
export { en } from "./en.js";
export { es } from "./es.js";

export type { WikiLocalization, WikiMessages, WikiTranslate } from "./define.js";
