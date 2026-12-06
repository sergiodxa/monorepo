/**
 * The two pages the window shows, the form that adds a note, and the buttons that copy a
 * note and open the Settings window. The favicon route exists so WebKit's automatic icon
 * request does not render the not-found page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { form, get, post, route } from "remix/routes";

/** Home lists notes and accepts one; about is a second page; the icon request stays empty. */
export default route({
	/** GET lists the notes; POST records one and redirects back here. */
	home: form("/"),
	/** A second document, so a link has somewhere to go. */
	about: get("/about"),
	/** WebKit asks for this on its own. An empty response keeps the not-found page out of the icon slot. */
	favicon: get("/favicon.ico"),
	/** POST copies the note at the posted index to the clipboard and comes back home. */
	copy: post("/copy"),
	/** POST opens the native Settings window and comes back home. */
	settings: post("/settings"),
});
