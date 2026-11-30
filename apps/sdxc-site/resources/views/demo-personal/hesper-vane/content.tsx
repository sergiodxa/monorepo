/**
 * The long text on Hesper Vane's site: chapters, stories, essays, reviews and project write-ups,
 * kept as Markdown in `content/` and read by name. Each page parses only the file it shows;
 * search reads the plain text of all of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixOptions } from "@sdxc/markdown/remix";
import type { Handle, RemixNode } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";

/** Every text's source, keyed by its path relative to this file. */
const SOURCES = import.meta.glob<string>("./content/**/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
});

/** Words a reader gets through in a minute, which reading times are counted from. */
const WORDS_PER_MINUTE = 240;

/**
 * The Markdown a body name points at.
 *
 * @param name The path under `content/` without its extension, such as `weir/candlemas`.
 * @returns The source, or an empty string for a name with no file, which renders as nothing.
 */
export function source(name: string): string {
	return SOURCES[`./content/${name}.md`] ?? "";
}

/** The words a body holds, counted from its source with the Markdown marks stripped. */
export function wordCount(name: string): number {
	return plainText(name).split(/\s+/).filter(Boolean).length;
}

/** Minutes to read a body at an unhurried pace, never fewer than one. */
export function readingMinutes(name: string): number {
	return Math.max(1, Math.round(wordCount(name) / WORDS_PER_MINUTE));
}

/** A body as plain text, for search and for excerpts. */
export function plainText(name: string): string {
	return source(name)
		.replace(/[*_#>`]/g, "")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/\s+/g, " ")
		.trim();
}

/** The first paragraph of a body as plain text, for a teaser. */
export function opening(name: string): string {
	let first =
		source(name)
			.split(/\n\s*\n/)
			.find((block) => !block.startsWith("#")) ?? "";
	return first
		.replace(/[*_>`]/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

namespace PlainHeading {
	export interface Props {
		[key: string]: unknown;
		children?: RemixNode;
		level: number;
	}
}

/**
 * A heading with no styling of its own, so the setting around it (a book page, an article)
 * decides its size and face.
 */
function PlainHeading(handle: Handle<PlainHeading.Props>) {
	return () => {
		let { children, level } = handle.props;
		if (level <= 2) return <h2>{children}</h2>;
		if (level === 3) return <h3>{children}</h3>;
		return <h4>{children}</h4>;
	};
}

/** A section break with no rule of its own; the setting draws it as an asterism. */
function PlainBreak() {
	return () => <hr />;
}

/** Long text renders through plain elements, every style coming from its setting. */
const PLAIN_COMPONENTS: NonNullable<RemixOptions["components"]> = {
	heading: PlainHeading,
	thematicBreak: PlainBreak,
};

namespace Body {
	export interface Props {
		/** The path under `content/` without its extension. */
		name: string;
	}
}

/**
 * A body's Markdown as plain elements, styled by whatever wraps it: the chapter reader sets
 * them as a book page, the essay page as an article.
 */
export function Body(handle: Handle<Body.Props>) {
	return () => {
		let parsed = Markdown.parse(source(handle.props.name));
		if (isFailure(parsed)) return null;
		return toRemix(parsed.data.document, { components: PLAIN_COMPONENTS });
	};
}
