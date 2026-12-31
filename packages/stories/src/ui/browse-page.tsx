/**
 * The page that browses an app's stories: the list beside the open one, which sits in an iframe
 * so its width and color scheme are its own. Every control is a link to another view, and the
 * styles are written here, apart from any design system the app's stories load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ScriptEntry } from "@remix-run/assets";
import type { Handle, RemixNode } from "@remix-run/component";

import { css } from "@remix-run/component";
import { ImportMap } from "@remix-run/component/server";

import type { SidebarFile } from "./sidebar.js";
import type { View } from "./view.js";

import { GridField } from "./grid-field.js";
import { Sidebar } from "./sidebar.js";
import { StoppedNavigationBar } from "./stopped-navigation.js";
import { StoryFrame } from "./story-frame.js";
import { storyHref, viewHref } from "./view.js";

export namespace BrowsePage {
	export interface Props {
		files: SidebarFile[];
		/** Widths in CSS pixels, by the name their link shows. */
		viewports: Readonly<Record<string, number>>;
		view: View;
		/** The script that runs the page. */
		script: ScriptEntry;
	}
}

/** The grid around a story: a strong line every fifth one, so empty space never reads as page. */
const BLUEPRINT = ["--grid-strong", "--grid"]
	.flatMap((line) => [
		`linear-gradient(var(${line}) 1px, transparent 1px)`,
		`linear-gradient(90deg, var(${line}) 1px, transparent 1px)`,
	])
	.join(", ");

/** Schemes offered, with `undefined` for the system's own. */
const SCHEMES = [
	{ label: "System", scheme: undefined },
	{ label: "Light", scheme: "light" },
	{ label: "Dark", scheme: "dark" },
] as const;

/** Directions offered, with `undefined` for the one the story's page declares. */
const DIRECTIONS = [
	{ label: "LTR", title: "As the story declares", dir: undefined },
	{ label: "RTL", title: "Right to left", dir: "rtl" },
] as const;

/** A set of links of which one is the current choice. */
function Choices(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div
			role="group"
			aria-label={handle.props.label}
			mix={css({
				display: "flex",
				gap: "2px",
				padding: "2px",
				borderRadius: "7px",
				background: "var(--hover)",
			})}
		>
			{handle.props.children}
		</div>
	);
}

/** One link of {@link Choices}. */
function Choice(
	handle: Handle<{ href: string; current: boolean; title?: string; children: RemixNode }>,
) {
	return () => (
		<a
			href={handle.props.href}
			title={handle.props.title}
			aria-current={handle.props.current ? "true" : undefined}
			mix={css({
				padding: "3px 9px",
				borderRadius: "5px",
				color: "var(--muted)",
				textDecoration: "none",
				whiteSpace: "nowrap",
				"&:hover": { color: "inherit" },
				"&[aria-current]": { background: "var(--surface)", color: "var(--text)" },
			})}
		>
			{handle.props.children}
		</a>
	);
}

/** Shown where the story goes when the app has none yet. */
function NoStories() {
	return () => (
		<div mix={css({ margin: "auto", maxInlineSize: "26rem", padding: "24px" })}>
			<h1 mix={css({ margin: "0 0 8px", fontSize: "16px" })}>No stories yet</h1>
			<p mix={css({ margin: 0, color: "var(--muted)" })}>
				Write one in a file that ends in <code>.stories.tsx</code>, beside the view it shows, and it
				appears here.
			</p>
		</div>
	);
}

/** Renders the whole browsing UI for one view. */
export function BrowsePage(handle: Handle<BrowsePage.Props>) {
	return () => {
		let { files, viewports, view, script } = handle.props;
		let width = view.width === undefined ? undefined : viewports[view.width];

		return (
			<html
				lang="en"
				mix={css({
					colorScheme: "light dark",
					"--surface": "light-dark(#ffffff, #1b1c1f)",
					"--canvas": "light-dark(#f3f5f9, #101319)",
					"--grid": "light-dark(#e6eaf3, #171b25)",
					"--grid-strong": "light-dark(#d5dcec, #212839)",
					"--text": "light-dark(#1c1d20, #ececee)",
					"--muted": "light-dark(#63656c, #9a9ca4)",
					"--line": "light-dark(#dcdde1, #2d2f34)",
					"--hover": "light-dark(#e9e9ed, #27292d)",
					"--accent": "light-dark(#1f5fd0, #3b7bf0)",
					"--on-accent": "#ffffff",
					"--failed": "light-dark(#b3261a, #ff8a7a)",
				})}
			>
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<title>{view.story ? `${view.story} · Stories` : "Stories"}</title>
					<ImportMap value={script.importMap} />
					<script type="module" src={script.href}></script>
				</head>
				<body
					mix={css({
						margin: 0,
						display: "grid",
						gridTemplateColumns: "17rem minmax(0, 1fr)",
						blockSize: "100dvh",
						font: "13px/1.45 system-ui, sans-serif",
						color: "var(--text)",
						background: "var(--canvas)",
						"& :focus-visible": { outline: "2px solid var(--accent)", outlineOffset: "1px" },
						"@media (max-width: 45rem)": {
							gridTemplateColumns: "minmax(0, 1fr)",
							gridTemplateRows: "14rem minmax(0, 1fr)",
						},
					})}
				>
					<div
						mix={css({
							overflow: "auto",
							padding: "12px",
							borderInlineEnd: "1px solid var(--line)",
							"@media (max-width: 45rem)": { borderBlockEnd: "1px solid var(--line)" },
						})}
					>
						<Sidebar files={files} view={view} />
					</div>

					<main
						mix={css({
							display: "grid",
							gridTemplateRows: "auto minmax(0, 1fr) auto",
							minInlineSize: 0,
						})}
					>
						<div
							mix={css({
								display: "flex",
								flexWrap: "wrap",
								alignItems: "center",
								gap: "8px 12px",
								padding: "8px 12px",
								borderBlockEnd: "1px solid var(--line)",
								background: "var(--surface)",
							})}
						>
							<Choices label="Width">
								{Object.entries(viewports).map(([name, pixels]) => (
									<Choice
										key={name}
										href={viewHref({ ...view, width: name })}
										current={view.width === name}
										title={`${pixels} px`}
									>
										{name}
									</Choice>
								))}
								<Choice
									href={viewHref({ ...view, width: undefined })}
									current={view.width === undefined}
								>
									full
								</Choice>
							</Choices>
							{width !== undefined && (
								<span
									mix={css({ color: "var(--muted)", fontVariantNumeric: "tabular-nums" })}
								>{`${width} px`}</span>
							)}
							<Choices label="Color scheme">
								{SCHEMES.map(({ label, scheme }) => (
									<Choice
										key={label}
										href={viewHref({ ...view, scheme })}
										current={view.scheme === scheme}
									>
										{label}
									</Choice>
								))}
							</Choices>
							<Choices label="Direction">
								{DIRECTIONS.map(({ label, title, dir }) => (
									<Choice
										key={label}
										href={viewHref({ ...view, dir })}
										current={view.dir === dir}
										title={title}
									>
										{label}
									</Choice>
								))}
							</Choices>
							<GridField view={view} />
							{view.story && (
								<a
									href={storyHref(view.story, view.dir)}
									target="_blank"
									rel="noreferrer"
									mix={css({ marginInlineStart: "auto", color: "inherit" })}
								>
									Open alone
								</a>
							)}
						</div>

						<div
							style={{ colorScheme: view.scheme ?? "light dark" }}
							mix={css({
								display: "flex",
								overflow: "auto",
								backgroundColor: "var(--canvas)",
								backgroundImage: BLUEPRINT,
								backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
								backgroundPosition: "top center",
							})}
						>
							{view.story ? (
								<StoryFrame
									story={view.story}
									width={width}
									scheme={view.scheme}
									dir={view.dir}
									grid={view.grid}
								/>
							) : (
								<NoStories />
							)}
						</div>

						<StoppedNavigationBar story={view.story ?? ""} />
					</main>
				</body>
			</html>
		);
	};
}
