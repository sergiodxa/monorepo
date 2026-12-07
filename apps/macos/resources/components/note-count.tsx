/**
 * The note count, kept live by reading the server's note event stream with `fetch`. With
 * `follow`, a change made outside the page (a drop, a Shortcut, a service) reloads the page
 * in place; when the stream cannot be read the server-rendered count stays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { isFailure, wrap } from "@sdxc/result";
import { Text } from "@sdxc/ui/text";
import { clientEntry, navigate } from "remix/component";

/** How long a change may wait for the page's own navigation before the page reloads itself. */
const FOLLOW_DELAY_MS = 1000;

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type NoteCountProps = {
	/** The note event stream's path. */
	src: string;
	/** The count when the page was rendered. */
	count: number;
	/** The store's revision when the page was rendered, which a later event is compared to. */
	revision: number;
	/** Reloads the page once the notes changed somewhere else. @default false */
	follow?: boolean;
};

/** One event of the stream: the count and the revision that produced it. */
interface CountEvent {
	count: number;
	revision: number;
}

/** The events in `text`, each a `data:` line holding JSON; anything else is skipped. */
export function parseCountEvents(text: string): CountEvent[] {
	let events: CountEvent[] = [];
	for (let line of text.split("\n")) {
		if (!line.startsWith("data: ")) continue;
		let parsed = wrap((): unknown => JSON.parse(line.slice(6)));
		if (isFailure(parsed)) continue;
		let value = parsed.data;
		if (typeof value !== "object" || value === null) continue;
		let count = Reflect.get(value, "count");
		let revision = Reflect.get(value, "revision");
		if (typeof count === "number" && typeof revision === "number") {
			events.push({ count, revision });
		}
	}
	return events;
}

/**
 * Reads `src` until `signal` aborts or the stream ends, calling `onEvent` for each event.
 * Answers whether the stream opened at all.
 */
async function readStream(
	src: string,
	signal: AbortSignal,
	onEvent: (event: CountEvent) => void,
): Promise<boolean> {
	let response = await wrap(() => fetch(src, { signal, cache: "no-store" }));
	if (isFailure(response) || !response.data.ok || response.data.body === null) return false;
	await readEvents(response.data.body, signal, onEvent);
	return true;
}

/**
 * Calls `onEvent` for each event in `body` until it ends or `signal` aborts. An abort
 * settles the pending read and the cancel, both of which WebKit rejects once a page's
 * fetch is aborted, so leaving the page ends the stream quietly.
 */
export async function readEvents(
	body: ReadableStream<Uint8Array>,
	signal: AbortSignal,
	onEvent: (event: CountEvent) => void,
): Promise<void> {
	let reader = body.getReader();
	let decoder = new TextDecoder();
	let buffer = "";
	signal.addEventListener("abort", () => void wrap(() => reader.cancel()));
	for (;;) {
		let chunk = await wrap(() => reader.read());
		if (isFailure(chunk) || chunk.data.done) return;
		buffer += decoder.decode(chunk.data.value, { stream: true });
		let end = buffer.lastIndexOf("\n\n");
		if (end === -1) continue;
		for (let event of parseCountEvents(buffer.slice(0, end))) onEvent(event);
		buffer = buffer.slice(end + 2);
	}
}

/**
 * Renders "N notes", pluralized in the page's language and marked `data-live` once the stream
 * answers. In the browser the translator is the one the entry registers from `<html lang>`.
 */
export const NoteCount: EntryComponent<NoteCountProps> = clientEntry(
	"~/resources/components/note-count#NoteCount",
	function NoteCount(handle) {
		let live: CountEvent | undefined;
		let timer: ReturnType<typeof setTimeout> | undefined;

		/** Reloads the page in place when the newest event still differs from what it shows. */
		function follow() {
			if (live === undefined || live.revision === handle.props.revision) return;
			void navigate(location.href, { history: "replace", resetScroll: false, resetFocus: false });
		}

		handle.queueTask(() => {
			if (handle.signal.aborted) return;
			handle.signal.addEventListener("abort", () => clearTimeout(timer));
			void readStream(handle.props.src, handle.signal, (event) => {
				live = event;
				void handle.update();
				if (handle.props.follow !== true || event.revision === handle.props.revision) return;
				clearTimeout(timer);
				timer = setTimeout(follow, FOLLOW_DELAY_MS);
			});
		});

		return () => {
			let count = live?.count ?? handle.props.count;
			let { t } = intl(handle);
			return (
				<Text>
					<span
						role="status"
						data-slot="note-count"
						data-live={live === undefined ? undefined : ""}
					>
						{t("noteCount.count", { count })}
						{live === undefined ? "" : t("noteCount.live")}
					</span>
				</Text>
			);
		};
	},
);
