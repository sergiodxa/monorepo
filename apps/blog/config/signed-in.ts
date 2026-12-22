/**
 * The name of the cookie that tells a page's scripts someone is signed in. Pages the edge caches
 * are the same for everyone, so this is how one learns to ask for what only this reader sees;
 * the session itself stays in a cookie no script can read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Present while the person is signed in; its value carries nothing. */
export const SIGNED_IN_COOKIE = "signed-in";
