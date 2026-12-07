/**
 * Every page and button of the notes app: the notes, a note in its own window, the windows
 * list, the Touch ID vault, the posts that reach macOS, and the live note stream and echo
 * socket. The favicon route keeps WebKit's icon request off the not-found page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { form, get, post, route } from "remix/routes";

/** The app's routes; every POST answers with a redirect to the page it came from. */
export default route({
	/** GET lists the notes; POST records one and redirects back here. */
	home: form("/"),
	/** App details and the controls for appearance, launch at login and updates. */
	about: get("/about"),
	/** WebKit asks for this on its own. An empty response keeps the not-found page out of the icon slot. */
	favicon: get("/favicon.ico"),
	/** POST copies the note at the posted index to the clipboard and comes back home. */
	copy: post("/copy"),
	/** POST opens the native Settings window and comes back home. */
	settings: post("/settings"),
	/** GET shows the private note once Touch ID unlocked it; POST saves it to the keychain. */
	vault: form("/vault"),
	/** POST locks the vault again. */
	vaultLock: post("/vault/lock"),
	/** One note on its own, the page a note's window shows. */
	note: get("/notes/:index"),
	/** POST opens the note at `:index` in a new window. */
	noteWindow: post("/notes/:index/window"),
	/** POST shows the share picker for the note at `:index`, then comes back to its page. */
	noteShare: post("/notes/:index/share"),
	/** POST adds the note at `:index` to Reminders, due tomorrow morning. */
	noteRemind: post("/notes/:index/remind"),
	/** POST adds a contact picked from the system picker to the end of the note at `:index`. */
	noteContact: post("/notes/:index/contact"),
	/** POST reads the note at `:index` aloud, or stops reading, by its `intent`. */
	noteSpeech: post("/notes/:index/speech"),
	/** Every open window, with buttons to focus, close or fill the screen with each. */
	windows: get("/windows"),
	/** POST focuses, closes or toggles full screen for the window `:id`. */
	window: post("/windows/:id"),
	/** POST asks where to save the notes as Markdown and writes them there. */
	export: post("/export"),
	/** POST asks for a text file and adds each of its lines as a note. */
	import: post("/import"),
	/** POST asks for confirmation in a native alert, then deletes every note. */
	clear: post("/clear"),
	/** POST shows the last exported file in Finder, or opens it in its app when `intent` is `open`. */
	reveal: post("/reveal"),
	/** POST opens the last exported file in Quick Look. */
	quickLook: post("/quick-look"),
	/** A server-sent event stream of the note count, a new event after every change. */
	noteEvents: get("/events/notes"),
	/** A WebSocket that welcomes the page and echoes each message back in capitals. */
	echo: get("/socket/echo"),
	/** POST deletes the saved crash reports the About page lists. */
	crashes: post("/crashes/clear"),
	/** POST changes the appearance, launch at login or checks for an update, by its `intent`. */
	system: post("/system"),
});
