/**
 * The CMS button that grants the blog a Music User Token: it loads MusicKit JS, configures it
 * with the short-lived developer token the server rendered for the signed-in admin, asks Apple
 * to authorize, and posts the token back so the sync can read the author's listening.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

/** Where Apple serves MusicKit JS v3. */
const MUSICKIT_URL = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";

/** The event MusicKit JS dispatches on `document` once its global is ready. */
const LOADED_EVENT = "musickitloaded";

/** Props of {@link AppleMusicAuthorize}, serialized into the page for hydration. */
export type AppleMusicAuthorizeProps = {
	/** A developer token limited to this origin and valid for an hour. */
	developerToken: string;
	/** Where the granted Music User Token is posted. */
	action: string;
	/** The button's text, which says whether this is a first grant or a renewal. */
	label: string;
};

/** The slice of a configured MusicKit instance the grant uses. */
interface MusicKitInstance {
	authorize(): Promise<string>;
}

/** The slice of the `MusicKit` global the grant uses. */
interface MusicKitGlobal {
	configure(options: {
		developerToken: string;
		app: { name: string; build: string };
	}): Promise<MusicKitInstance>;
}

/** Whether `value` is a usable `MusicKit` global. */
function isMusicKit(value: unknown): value is MusicKitGlobal {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof Reflect.get(value, "configure") === "function"
	);
}

/** Whether `value` is a configured MusicKit instance. */
function isInstance(value: unknown): value is MusicKitInstance {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof Reflect.get(value, "authorize") === "function"
	);
}

/**
 * The `MusicKit` global, loading Apple's script the first time it is asked for.
 *
 * @returns The global, or `null` when the script failed to load.
 */
function loadMusicKit(): Promise<MusicKitGlobal | null> {
	let ready = Reflect.get(window, "MusicKit");
	if (isMusicKit(ready)) return Promise.resolve(ready);

	return new Promise((resolve) => {
		document.addEventListener(
			LOADED_EVENT,
			() => {
				let loaded = Reflect.get(window, "MusicKit");
				resolve(isMusicKit(loaded) ? loaded : null);
			},
			{ once: true },
		);

		if (document.querySelector(`script[src="${MUSICKIT_URL}"]`)) return;
		let script = document.createElement("script");
		script.src = MUSICKIT_URL;
		script.async = true;
		script.addEventListener("error", () => resolve(null), { once: true });
		document.head.appendChild(script);
	});
}

/**
 * Runs Apple's authorization and stores the token it grants, then reloads the page so the
 * CMS shows the new state. Every failure is reported beside the button and leaves the stored
 * token as it was.
 */
export const AppleMusicAuthorize = clientEntry(
	import.meta.url,
	function AppleMusicAuthorize(handle: Handle<AppleMusicAuthorizeProps>) {
		let working = false;
		let problem: string | null = null;

		/** Reports `message` beside the button and enables it again. */
		function fail(message: string) {
			working = false;
			problem = message;
			void handle.update();
		}

		/** The whole grant, from loading MusicKit to posting the token. */
		async function authorize() {
			working = true;
			problem = null;
			void handle.update();

			let musicKit = await loadMusicKit();
			if (musicKit === null) return fail("MusicKit JS did not load.");

			let instance: unknown = await musicKit
				.configure({
					developerToken: handle.props.developerToken,
					app: { name: "sergiodxa.com", build: "1" },
				})
				.catch(() => null);
			if (!isInstance(instance)) return fail("MusicKit JS refused the developer token.");

			let token: unknown = await instance.authorize().catch(() => null);
			if (typeof token !== "string" || token === "") {
				return fail("Apple Music did not grant access.");
			}

			let body = new FormData();
			body.set("token", token);
			let response = await fetch(handle.props.action, { method: "POST", body }).catch(() => null);
			if (!response?.ok) return fail("The token could not be stored.");

			window.location.reload();
		}

		return () => (
			<div mix={[vstack({ gap: 2, align: "start" })]}>
				<Button
					type="button"
					color="brand"
					size="sm"
					disabled={working}
					mix={[on("click", () => void authorize())]}
				>
					{working ? "Authorizing…" : handle.props.label}
				</Button>
				{problem ? (
					<p role="status" mix={[m(0), text("sm"), fg("warning")]}>
						{problem}
					</p>
				) : null}
			</div>
		);
	},
);
