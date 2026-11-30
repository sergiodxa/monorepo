/**
 * What every Hesper Vane page is drawn from: the request's context, the reader's settings and
 * the reader's place in a story, read once per request so each page takes them as props.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DemoPersonalContext } from "~/resources/views/demo-personal";
import type { ReaderPrefs } from "~/resources/views/demo-personal/hesper-vane/theme";

import {
	PLACE_COOKIE,
	readCookie,
	readPrefs,
	SAVED_PARAM,
} from "~/resources/views/demo-personal/hesper-vane/theme";

/** A reader's bookmark: the story and the chapter they asked to come back to. */
export interface Place {
	story: string;
	chapter: string;
}

/** The inputs every page renders from. */
export interface View {
	context: DemoPersonalContext;
	prefs: ReaderPrefs;
	/** The reader's kept place, or `null` before they keep one. */
	place: Place | null;
	/** What a post just saved (`reader` or `place`), for a one-line acknowledgement; else `null`. */
	saved: string | null;
}

/** Reads `story/chapter`, or `null` for anything else. */
export function parsePlace(value: string | null): Place | null {
	let [story, chapter, ...rest] = (value ?? "").split("/");
	if (story === undefined || chapter === undefined || rest.length > 0) return null;
	if (story === "" || chapter === "") return null;
	return { story, chapter };
}

/** Reads the view a request is drawn with, from the reader's cookies. */
export function readView(context: DemoPersonalContext): View {
	return {
		context,
		prefs: readPrefs(context.request),
		place: parsePlace(readCookie(context.request, PLACE_COOKIE)),
		saved: context.query.get(SAVED_PARAM),
	};
}
