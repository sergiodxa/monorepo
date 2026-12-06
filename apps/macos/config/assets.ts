/**
 * Where the document finds its stylesheet and its browser entry. The host serves
 * every path under `/assets/` from the built bundle, so these addresses and the
 * build's output names have to agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The compiled `resources/css/app.css`: reset, palette and theme in one file. */
export const STYLESHEET_HREF = "/assets/app.css";

/** The compiled `bootstrap/browser.ts`, which hydrates the page's islands. */
export const ENTRY_SCRIPT_SRC = "/assets/browser.js";
