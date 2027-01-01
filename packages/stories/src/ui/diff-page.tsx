/**
 * The page that shows what a comparison found: each changed picture before and after, side by side
 * where there is room, and the stories that came, went or do not render.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { css } from "@remix-run/component";

import type { CheckFailure } from "../server/check.js";
import type { Change, DiffReport } from "../server/diff.js";

export namespace DiffPage {
	export interface Props {
		/** What the stories were compared with, such as `main`. */
		base: string;
		report: DiffReport;
	}
}

/** Renders the whole document; it needs no script, so it opens straight from the disk. */
export function DiffPage(handle: Handle<DiffPage.Props>) {
	return () => {
		let { base, report } = handle.props;
		let { changed, added, removed, same, failures, baseFailures, skipped } = report;
		return (
			<html lang="en">
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<meta name="color-scheme" content="light dark" />
					<title>{`Stories compared with ${base}`}</title>
				</head>
				<body
					mix={css({
						margin: 0,
						padding: "24px",
						font: "14px/1.5 system-ui, sans-serif",
						background: "light-dark(#f4f4f5, #18181b)",
						color: "light-dark(#18181b, #f4f4f5)",
					})}
				>
					<h1 mix={css({ margin: 0, fontSize: "20px" })}>{`Stories compared with ${base}`}</h1>
					<p mix={css({ margin: "4px 0 24px" })}>
						{`${changed.length} changed, ${same} the same`}
						{report.base ? ` · ${report.base.slice(0, 9)}` : ""}
					</p>
					{changed.map((change) => (
						<ChangedStory change={change} />
					))}
					<StoryList title="New" items={added} />
					<StoryList title="Gone" items={removed} />
					<StoryList title="Do not render" items={failures.map(describe)} />
					<StoryList title={`Did not render in ${base}`} items={baseFailures.map(describe)} />
					<StoryList title="Left out" items={skipped} />
				</body>
			</html>
		);
	};
}

/** One changed picture, named as the command that draws it alone takes it. */
function ChangedStory(handle: Handle<{ change: Change }>) {
	return () => {
		let { change } = handle.props;
		let { story, width, scheme, dir, pixels } = change;
		return (
			<section mix={css({ margin: "0 0 32px" })}>
				<h2 mix={css({ margin: 0, fontSize: "15px", overflowWrap: "anywhere" })}>{story}</h2>
				<p mix={css({ margin: "0 0 8px" })}>
					{[`${width}px`, scheme, dir].filter(Boolean).join(", ")}
					{` · ${pixels.toLocaleString("en-US")} ${pixels === 1 ? "pixel" : "pixels"}`}
				</p>
				<div
					mix={css({ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start" })}
				>
					<Picture label="Before" side="before" change={change} />
					<Picture label="After" side="after" change={change} />
				</div>
			</section>
		);
	};
}

namespace Picture {
	export interface Props {
		label: string;
		side: "before" | "after";
		change: Change;
	}
}

/** One of the two pictures, which opens in full, framed where it differs from the other. */
function Picture(handle: Handle<Picture.Props>) {
	return () => {
		let { label, side, change } = handle.props;
		let { box, size, width } = change;
		let path = change[side];
		let href = encodeURI(path.slice(path.lastIndexOf(`${side}/${change.story}`)));
		let across = (value: number) => `${(value / size.width) * 100}%`;
		let down = (value: number) => `${(value / size.height) * 100}%`;
		return (
			<figure
				mix={css({ margin: 0, flex: "0 1 auto", minInlineSize: 0 })}
				style={{ width: `min(${width}px, max(50% - 8px, 320px))` }}
			>
				<figcaption>{label}</figcaption>
				<a
					href={href}
					style={{ aspectRatio: `${size.width} / ${size.height}` }}
					mix={css({
						position: "relative",
						display: "block",
						background: "light-dark(#e4e4e7, #27272a)",
					})}
				>
					<img
						src={href}
						alt={`${change.story}, ${label.toLowerCase()}`}
						loading="lazy"
						mix={css({ display: "block", maxInlineSize: "100%" })}
					/>
					<span
						style={{
							left: across(box.x),
							top: down(box.y),
							width: across(box.width),
							height: down(box.height),
						}}
						mix={css({ position: "absolute", outline: "2px solid #e11d48", outlineOffset: "2px" })}
					/>
				</a>
			</figure>
		);
	};
}

/** A heading over names, or nothing when there are none. */
function StoryList(handle: Handle<{ title: string; items: readonly string[] }>) {
	return () => {
		let { title, items } = handle.props;
		if (items.length === 0) return null;
		return (
			<section mix={css({ margin: "0 0 24px" })}>
				<h2 mix={css({ margin: 0, fontSize: "15px" })}>{`${title} (${items.length})`}</h2>
				<ul mix={css({ margin: 0, paddingInlineStart: "20px", overflowWrap: "anywhere" })}>
					{items.map((item) => (
						<li>{item}</li>
					))}
				</ul>
			</section>
		);
	};
}

/** A failure in one line. */
function describe({ file, story, message }: CheckFailure): string {
	return `${story === undefined ? file : `${file}, ${story}`}: ${message.split("\n", 1)[0]}`;
}
