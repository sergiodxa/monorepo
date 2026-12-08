/**
 * A non-modal side sheet showing one record whose open state lives in the URL: the server
 * renders it when the page's query names a record, Close is a link back to the list, and
 * the list behind stays interactive. A small island adds Esc, ↑/↓ (k/j) and copy link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ChevronDownIcon, ChevronUpIcon, LinkIcon, XIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, borderEdge, fg, outline } from "@sdxc/u/color";
import { opacity, rounded, shadow, transition } from "@sdxc/u/effects";
import { cursor, pointerEvents, raw, mergeMix } from "@sdxc/u/general";
import {
	absolute,
	container,
	fixed,
	flex,
	gap,
	hstack,
	inlineFlex,
	items,
	justify,
	shrink,
	vstack,
} from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { bs, is, m, minBs, p, pb, pi } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, tabularNums, text, truncate, weight } from "@sdxc/u/typography";

import type { DetailSheetKeyScope } from "./mixins/detail-sheet-keys.js";

import { copyPermalink } from "./mixins/copy-permalink.js";
import { DETAIL_SHEET_LINK_ATTRIBUTE, detailSheetKeys } from "./mixins/detail-sheet-keys.js";

/** Container the sheet's viewport layer names, so the panel answers the viewport's width. */
const SHEET_CONTAINER = "ui-detail-sheet" as const;

/** Below this width the panel becomes a bottom sheet. */
const NARROW_QUERY = `@container ${SHEET_CONTAINER} (width < 40rem)` as const;

/** Where the sheet's keys answer when `keys` is left unset. */
const DEFAULT_KEY_SCOPE: DetailSheetKeyScope = "page";

/** The marker attribute the sheet's layouts select their parts by. */
const PART = "data-detail-sheet-part";

/**
 * Prop types for {@link DetailSheet}, its parts and {@link DetailSheetControls}.
 */
export namespace DetailSheet {
	/** Every string the sheet's controls announce; none of them is visible text. */
	export interface Labels {
		/** Close link's name, such as "Close". */
		close: string;
		/** Copy button's name, such as "Copy link". */
		copyLink: string;
		/** Announced once the link is on the clipboard, such as "Link copied". */
		linkCopied: string;
		/** Previous link's name, such as "Previous monitor". */
		previous: string;
		/** Next link's name, such as "Next monitor". */
		next: string;
		/** Read before the `n / N` counter, such as "Monitor". */
		position: string;
	}

	/** Where the open record sits in the list behind, and the links to its neighbours. */
	export interface Position {
		/** The open record's 1-based place in the list. */
		index: number;
		total: number;
		/** The list URL with the previous record open; `null` at the first. */
		previousHref?: string | null;
		/** The list URL with the next record open; `null` at the last. */
		nextHref?: string | null;
	}

	/** Every native `<aside>` attribute, plus the sheet's id and look. */
	export interface Props extends Omit<TagProps<"aside">, "id"> {
		/** The sheet's id; its {@link DetailSheet.Title} takes `${id}-title`. */
		id: string;
		/** Floats the sheet off the viewport edges as a rounded card. */
		inset?: boolean;
	}

	/** What the sheet shares with its parts. */
	export interface Context {
		/** The sheet's id, which names the copy button's field. */
		id: string;
		/** The heading's id, which names the sheet. */
		titleId: string;
	}

	/** Every attribute {@link DetailSheetControls} takes but the sheet's id, read from the sheet. */
	export type ControlsProps = Omit<
		DetailSheetControlsProps,
		"sheetId" | "index" | "total" | "previousHref" | "nextHref"
	> & {
		/** Shows `n / N` with previous/next links and their keys. */
		position?: Position;
	};
}

/**
 * Props {@link DetailSheetControls} serializes into the page for hydration, which is why
 * they are a `type`: `SerializableProps` rejects an interface.
 */
export type DetailSheetControlsProps = {
	/** The sheet's id, which names the permalink field. */
	sheetId: string;
	closeHref: string;
	permalink?: string;
	index?: number;
	total?: number;
	previousHref?: string | null;
	nextHref?: string | null;
	/** The frame the navigation links load into. */
	target?: string;
	labels: DetailSheet.Labels;
	/** Where Esc, k/j and ↑/↓ answer. */
	keys?: DetailSheetKeyScope;
};

/**
 * The square, quiet look every header control shares, links and the copy button alike.
 */
function controlStyle() {
	return [
		inlineFlex(),
		items("center"),
		justify("center"),
		shrink(0),
		is("2rem"),
		bs("2rem"),
		rounded("md"),
		border({ color: "transparent", width: 0 }),
		bg("transparent"),
		fg("neutral.muted"),
		cursor("pointer"),
		transition("color, background-color"),
		hover([fg("neutral.emphasis"), bg("neutral.tint")]),
		focusVisible(outline({ color: "brand.ring", width: 2, offset: -2 })),
		when('&[aria-disabled="true"]', [opacity(40), pointerEvents("none")]),
	];
}

/**
 * Renders a header navigation link, or an inert placeholder in its place when there is
 * no record that way, so the controls keep their positions at either end of the list.
 */
function NavLink(
	handle: Handle<{
		link: string;
		rel?: string;
		href?: string | null;
		label: string;
		keys: string;
		target?: string;
		children: RemixNode;
	}>,
) {
	return () => {
		let { link, rel, href, label, keys, target, children } = handle.props;

		return (
			<a
				href={href ?? undefined}
				aria-label={label}
				title={label}
				aria-keyshortcuts={keys}
				aria-disabled={href ? undefined : "true"}
				data-rmx-target={href ? target : undefined}
				rel={rel}
				{...{ [DETAIL_SHEET_LINK_ATTRIBUTE]: link }}
				mix={controlStyle()}
			>
				{children}
			</a>
		);
	};
}

/**
 * The sheet's header controls as an island: `n / N` with previous/next links, copy link
 * and Close. Server HTML renders every link; once hydrated, Esc, k/j and ↑/↓ follow them
 * and focus moves into the sheet. Loads from `@sdxc/ui/app/detail-sheet#DetailSheetControls`.
 *
 * @example
 * <DetailSheetControls sheetId="monitor" closeHref="/monitors" labels={labels} />
 */
export const DetailSheetControls: EntryComponent<DetailSheetControlsProps> = clientEntry(
	"@sdxc/ui/app/detail-sheet#DetailSheetControls",
	function DetailSheetControls(handle) {
		return () => {
			let { closeHref, permalink, index, total, previousHref, nextHref, target, labels, keys } =
				handle.props;
			let positioned = index !== undefined && total !== undefined;

			return (
				<div
					data-slot="detail-sheet-controls"
					mix={[
						hstack({ gap: 0.5, align: "center" }),
						shrink(0),
						detailSheetKeys(keys ?? DEFAULT_KEY_SCOPE),
					]}
				>
					{positioned ? (
						<>
							<span
								data-slot="detail-sheet-position"
								mix={[
									pi(1.5),
									text("xs"),
									fg("neutral.muted"),
									tabularNums(),
									raw({ whiteSpace: "nowrap" }),
								]}
							>
								<span mix={[visuallyHidden()]}>{`${labels.position} `}</span>
								{`${index} / ${total}`}
							</span>
							<NavLink
								link="previous"
								rel="prev"
								href={previousHref}
								label={labels.previous}
								keys="k ArrowUp"
								target={target}
							>
								<ChevronUpIcon size={16} aria-hidden="true" />
							</NavLink>
							<NavLink
								link="next"
								rel="next"
								href={nextHref}
								label={labels.next}
								keys="j ArrowDown"
								target={target}
							>
								<ChevronDownIcon size={16} aria-hidden="true" />
							</NavLink>
						</>
					) : null}
					{permalink ? (
						<button
							type="button"
							data-slot="detail-sheet-copy"
							aria-label={labels.copyLink}
							title={labels.copyLink}
							mix={[
								...controlStyle(),
								when("&[data-copied]", fg("success")),
								copyPermalink(permalink, labels.linkCopied),
							]}
						>
							<LinkIcon size={16} aria-hidden="true" />
							<span role="status" mix={[visuallyHidden()]} />
						</button>
					) : null}
					<NavLink link="close" href={closeHref} label={labels.close} keys="Escape" target={target}>
						<XIcon size={16} aria-hidden="true" />
					</NavLink>
				</div>
			);
		};
	},
);

/**
 * Renders an `<aside>` named by its {@link DetailSheet.Title} over the viewport, passing the
 * pointer through to the page, with the panel docked to its inline end at
 * `--ui-app-detail-sheet-width`, or a bottom sheet below 40rem. The panel stacks its
 * {@link DetailSheet.Header}, {@link DetailSheet.Body} and {@link DetailSheet.Footer}; the body
 * takes the room left and scrolls. Never a modal; destructive actions confirm in the app's flow.
 *
 * @param handle Runtime handle carrying the `<aside>`'s props.
 * @returns The render function producing the sheet's markup.
 * @example
 * <DetailSheet id="monitor">
 * 	<DetailSheet.Header>
 * 		<DetailSheet.Title>{selected.name}</DetailSheet.Title>
 * 		<DetailSheet.Actions>
 * 			<DetailSheet.Controls closeHref="/monitors#monitor-42" permalink={`/monitors/${selected.id}`} labels={labels} />
 * 		</DetailSheet.Actions>
 * 	</DetailSheet.Header>
 * 	<DetailSheet.Body><PropertyList>…</PropertyList></DetailSheet.Body>
 * </DetailSheet>
 */
export function DetailSheet(handle: Handle<DetailSheet.Props, DetailSheet.Context>) {
	return () => {
		let { id, inset, children, mix, ...rest } = handle.props;
		let titleId = `${id}-title`;
		let edge = inset ? "var(--ui-app-inset-gap, 0.5rem)" : "0px";
		handle.context.set({ id, titleId });

		return (
			<aside
				id={id}
				aria-labelledby={titleId}
				tabIndex={-1}
				data-slot="detail-sheet"
				data-inset={inset ? "" : undefined}
				{...rest}
				mix={mergeMix(
					[
						fixed(),
						z(30),
						raw({
							insetBlockStart: "var(--ui-app-detail-sheet-top, 0px)",
							insetBlockEnd: 0,
							insetInline: 0,
						}),
						container(SHEET_CONTAINER),
						pointerEvents("none"),
						outline("none"),
					],
					mix,
				)}
			>
				<div
					data-slot="detail-sheet-panel"
					mix={[
						absolute(),
						flex(),
						raw({ flexDirection: "column" }),
						pointerEvents("auto"),
						bg(),
						fg(),
						text("sm"),
						shadow("xl"),
						overflow("hidden"),
						/**
						 * Every edge and size lives in one rule with its narrow override, so the bottom
						 * sheet always wins below 40rem whatever order the stylesheet layers land in.
						 */
						raw({
							insetBlockStart: edge,
							insetBlockEnd: edge,
							insetInlineEnd: edge,
							insetInlineStart: "auto",
							inlineSize: `min(var(--ui-app-detail-sheet-width, clamp(28rem, 36cqi, 36rem)), calc(100cqi - 2 * ${edge}))`,
							borderInlineStart: "1px solid var(--ui-neutral-border)",
							borderRadius: inset ? "var(--ui-app-inset-radius, 0.75rem)" : "0",
							[NARROW_QUERY]: {
								insetBlockStart: "auto",
								insetInline: "0",
								insetBlockEnd: "0",
								inlineSize: "100%",
								maxBlockSize: "85%",
								borderInlineStart: "0",
								borderBlockStart: "1px solid var(--ui-neutral-border)",
								borderRadius:
									"var(--ui-app-inset-radius, 0.75rem) var(--ui-app-inset-radius, 0.75rem) 0 0",
							},
						}),
					]}
				>
					{children}
				</div>
			</aside>
		);
	};
}

/**
 * The sheet's header, pinned above the body: its {@link DetailSheet.Title} and
 * {@link DetailSheet.Description} stack at the start, and {@link DetailSheet.Actions} sits at
 * the end of the first line, whichever order they are written in.
 *
 * @param handle Runtime handle carrying the `<header>`'s props.
 * @returns The render function producing the header.
 * @example <DetailSheet.Header><DetailSheet.Title>api.example.com</DetailSheet.Title></DetailSheet.Header>
 */
DetailSheet.Header = function DetailSheetHeader(handle: Handle<TagProps<"header">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<header
				data-slot="detail-sheet-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							gridAutoColumns: "auto",
							alignItems: "start",
							columnGap: "0.75rem",
							rowGap: "0.125rem",
						}),
						pi(4),
						pb(3),
						borderEdge("bottom", { width: 1, color: "neutral" }),
						shrink(0),
						when(`& > :not([${PART}=actions])`, raw({ gridColumn: "1" })),
						when(
							`&:has(> [${PART}=description]) > [${PART}=actions]`,
							raw({ gridRow: "1 / span 2" }),
						),
					],
					mix,
				)}
			>
				{children}
			</header>
		);
	};
};

/**
 * The record's name as the sheet's heading, truncated to one line; it names the sheet.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <DetailSheet.Title>api.example.com</DetailSheet.Title>
 */
DetailSheet.Title = function DetailSheetTitle(handle: Handle<TagProps<"h2">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(DetailSheet) as DetailSheet.Context | undefined;
		return (
			<h2
				id={context?.titleId}
				data-slot="detail-sheet-title"
				data-detail-sheet-part="title"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						text("base"),
						weight("semibold"),
						leading("1.5rem"),
						truncate(),
						raw({ paddingBlockStart: "0.25rem" }),
					],
					mix,
				)}
			>
				{children}
			</h2>
		);
	};
};

/**
 * A muted line under the title: an id, a status, a host.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 * @example <DetailSheet.Description>Checked every minute from 3 regions</DetailSheet.Description>
 */
DetailSheet.Description = function DetailSheetDescription(handle: Handle<TagProps<"p">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="detail-sheet-description"
				data-detail-sheet-part="description"
				{...rest}
				mix={mergeMix([m(0), text("sm"), fg("neutral.muted")], mix)}
			>
				{children}
			</p>
		);
	};
};

/**
 * The header's end: the record's own controls followed by {@link DetailSheet.Controls}, in a
 * row at least one control tall.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example <DetailSheet.Actions><Button>Edit</Button><DetailSheet.Controls … /></DetailSheet.Actions>
 */
DetailSheet.Actions = function DetailSheetActions(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="detail-sheet-actions"
				data-detail-sheet-part="actions"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 1, align: "center" }),
						shrink(0),
						minBs("2rem"),
						raw({ gridColumn: "2", gridRow: "1" }),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The sheet's navigation island, {@link DetailSheetControls}, for the sheet it sits in: Close
 * and Esc follow `closeHref`, `position` adds `n / N` with previous/next links and their keys,
 * and `permalink` adds the copy button.
 *
 * @param handle Runtime handle carrying the controls' props.
 * @returns The render function producing the island.
 * @example <DetailSheet.Controls closeHref="/monitors" position={{ index: 3, total: 84 }} labels={labels} />
 */
DetailSheet.Controls = function DetailSheetControlsPart(handle: Handle<DetailSheet.ControlsProps>) {
	return () => {
		let { position, ...rest } = handle.props;
		let context = handle.context.get(DetailSheet) as DetailSheet.Context | undefined;
		return (
			<DetailSheetControls
				{...rest}
				sheetId={context?.id ?? ""}
				index={position?.index}
				total={position?.total}
				previousHref={position?.previousHref ?? null}
				nextHref={position?.nextHref ?? null}
			/>
		);
	};
};

/**
 * The record's detail, such as a `PropertyList`, a `Timeline` or notes: it takes the panel's
 * free height and scrolls on its own.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the body.
 * @example <DetailSheet.Body><PropertyList>…</PropertyList></DetailSheet.Body>
 */
DetailSheet.Body = function DetailSheetBody(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="detail-sheet-body"
				{...rest}
				mix={mergeMix(
					[raw({ flex: "1 1 auto" }), minBs(0), overflow("auto"), p(4), vstack({ gap: 5 })],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The record's own actions, pinned under the body and set at its end.
 *
 * @param handle Runtime handle carrying the footer's props.
 * @returns The render function producing the footer.
 * @example <DetailSheet.Footer><Button>Pause</Button></DetailSheet.Footer>
 */
DetailSheet.Footer = function DetailSheetFooter(handle: Handle<TagProps<"footer">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<footer
				data-slot="detail-sheet-footer"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						justify("end"),
						gap(2),
						pi(4),
						pb(3),
						shrink(0),
						borderEdge("top", { width: 1, color: "neutral" }),
					],
					mix,
				)}
			>
				{children}
			</footer>
		);
	};
};
