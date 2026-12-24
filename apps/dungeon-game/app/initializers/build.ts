/**
 * The build the Worker belongs to. The document hands it to the page and `/version` answers it, so the
 * two compare the same name, and the pages of the wiki are cached under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The name of the build, or null on the dev server, whose code changes under one page. */
export const BUILD = typeof __BUILD_ID__ === "undefined" ? null : __BUILD_ID__;
