/**
 * The box of facts about what a page describes: its images, and rows of labels and values in groups.
 * A page's own infobox and the `infobox` tag draw with the same component.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, minIs, p, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { overflowWrap, text, textAlign, weight } from "@sdxc/u/typography";
import { Disclosure } from "@sdxc/ui/disclosure";

import type {
	Infobox as InfoboxData,
	InfoboxGroup,
	InfoboxImage,
	InfoboxRow,
} from "../../types.js";

import { ArticleScope } from "../scope.js";
import { SPOILER_ATTRIBUTE } from "../spoiler-setting.js";
import { printOpen } from "../styles.js";
import { safeURL } from "../urls.js";

import { Chevron } from "./collapsible.js";
import { Spoiler } from "./spoiler.js";
import { Tab, Tabs } from "./tabs.js";

/** Types of {@link Infobox}. */
export namespace Infobox {
	/** The facts and what they are about. */
	export interface Props extends InfoboxData {
		/** Heads the box and names it for a screen reader. */
		title?: string;
		/** The language of the facts, when it differs from the page around them. */
		lang?: string;
		/** Whether text runs beside the box where there is room for both. */
		float?: boolean;
		children?: RemixNode;
	}
}

/**
 * Draws the box. A floating one is `20rem` wide beside at least as much text, and as wide as the text
 * where that would not fit; the widths depend on the room itself, so any template may hold it.
 */
export function Infobox(handle: Handle<Infobox.Props>) {
	return () => {
		let { title, lang, float, images = [], groups } = handle.props;
		let titleId = `${handle.id}-title`;

		return (
			<aside
				lang={lang}
				aria-labelledby={title ? titleId : undefined}
				data-wiki-infobox
				mix={[
					text("sm"),
					minIs(0),
					rounded("md"),
					border({ color: "neutral.border", width: 1 }),
					bg("neutral.tint"),
					overflow("clip"),
					overflowWrap("anywhere"),
					float &&
						raw({
							float: "inline-end",
							inlineSize: "min(100%, max(20rem, (40rem - 100%) * 999))",
							marginInlineStart: "clamp(0px, (100% - 40rem) * 999, 1.5rem)",
							marginBlockEnd: "1rem",
						}),
				]}
			>
				{title && (
					<p
						id={titleId}
						mix={[m(0), pi(3), pb(2), textAlign("center"), weight("semibold"), text("base")]}
					>
						{title}
					</p>
				)}
				<Images images={images} name={title} />
				{groups.map((group, index) => (
					<Group key={index} group={group} />
				))}
			</aside>
		);
	};
}

/** The images, behind a tab each when there are several, named by their captions. */
function Images(handle: Handle<{ images: InfoboxImage[]; name?: string }>) {
	return () => {
		let shown = handle.props.images.filter((image) => safeURL(image.src) !== undefined);
		let [first] = shown;
		if (first === undefined) return null;
		if (shown.length === 1) return <Picture image={first} name={handle.props.name} captioned />;

		let { translate } = handle.context.get(ArticleScope);
		return (
			<div role="group" aria-label={translate("infobox.images")}>
				<Tabs>
					{shown.map((image, index) => (
						<Tab key={index} title={image.caption ?? String(index + 1)} selected={index === 0}>
							<Picture image={image} name={handle.props.name} />
						</Tab>
					))}
				</Tabs>
			</div>
		);
	};
}

/** One image, described by its `alt`, its caption or what the box is about, in that order. */
function Picture(handle: Handle<{ image: InfoboxImage; name?: string; captioned?: boolean }>) {
	return () => {
		let { image, name, captioned } = handle.props;
		return (
			<figure mix={[when("&&", m(0)), pi(3), textAlign("center")]}>
				<img
					src={image.src}
					alt={image.alt ?? image.caption ?? name ?? ""}
					mix={[raw({ display: "block", maxInlineSize: "100%", marginInline: "auto" })]}
				/>
				{captioned && image.caption && (
					<figcaption mix={[pb(2), fg("neutral")]}>{image.caption}</figcaption>
				)}
			</figure>
		);
	};
}

/**
 * A group of rows. One marked as a spoiler, or that starts collapsed, opens by its title; a collapsed
 * group with no title has nothing to open it by, so it shows its rows.
 */
function Group(handle: Handle<{ group: InfoboxGroup }>) {
	return () => {
		let { title, collapsed, spoiler, rows } = handle.props.group;
		let { translate } = handle.context.get(ArticleScope);
		let list = <Rows rows={rows} />;

		if (spoiler || (collapsed && title)) {
			let marker = spoiler ? { [SPOILER_ATTRIBUTE]: "" } : {};
			let hint = title ? `${translate("spoiler.label")}: ${title}` : translate("spoiler.reveal");
			return (
				<Disclosure
					{...marker}
					mix={[
						when("&&", [
							rounded("none"),
							border({ width: 0 }),
							borderEdge("block-start", { color: "neutral", width: 1 }),
						]),
						!spoiler && printOpen(),
					]}
				>
					<Disclosure.Trigger mix={[pb(2)]}>
						{spoiler ? hint : title}
						<Chevron />
					</Disclosure.Trigger>
					<Disclosure.Panel mix={[when("&&", p(0))]}>{list}</Disclosure.Panel>
				</Disclosure>
			);
		}

		return (
			<div mix={[borderEdge("block-start", { color: "neutral", width: 1 })]}>
				{title && (
					<p mix={[m(0), pi(3), pb(2), weight("medium"), fg("neutral.emphasis")]}>{title}</p>
				)}
				{list}
			</div>
		);
	};
}

/** The rows of a group. A spoiler hides its value and keeps its label, which says what it reveals. */
function Rows(handle: Handle<{ rows: InfoboxRow[] }>) {
	return () => {
		let scope = handle.context.get(ArticleScope);
		return (
			<dl mix={[m(0)]}>
				{handle.props.rows.map((row, index) => {
					let value = scope.inline(row.value);
					return (
						<div
							key={index}
							data-row={row.id}
							mix={[
								grid(),
								raw({ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)", columnGap: "0.75rem" }),
								pi(3),
								pb(1.5),
								index > 0 && borderEdge("block-start", { color: "neutral", width: 1 }),
							]}
						>
							<dt mix={[weight("medium"), fg("neutral")]}>{row.label}</dt>
							<dd mix={[m(0), minIs(0), fg("neutral.emphasis")]}>
								{row.spoiler ? <Spoiler display="inline">{value}</Spoiler> : value}
							</dd>
						</div>
					);
				})}
			</dl>
		);
	};
}

/** The `infobox` tag, which stands beside the text about its subject. */
export function InfoboxTag(handle: Handle<Omit<Infobox.Props, "float" | "lang">>) {
	return () => <Infobox {...handle.props} float />;
}
