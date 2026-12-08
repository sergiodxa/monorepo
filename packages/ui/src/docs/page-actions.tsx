/**
 * The "Copy page" split button a docs page carries in its header, as pieces: the copy half
 * fetches the page's Markdown twin, and the chevron opens a menu of places to take the page
 * (View as Markdown, Open in Claude, Edit on GitHub). Only the copy hydrates; the menu is HTML.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { attrs, clientEntry } from "@remix-run/component";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { inlineFlex, items, shrink, vstack } from "@sdxc/u/layout";
import { maxIs, mis } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Menu } from "../components/menu.js";
import { copyFeedback } from "../mixins/copy-feedback.js";

import { copyFromUrl } from "./mixins/copy-from-url.js";

/** The corner radius every button draws, which the split button keeps on its outer corners. */
const RADIUS = "var(--ui-radius-md, 0.375rem)";

/** The marker attribute the split button lays its halves out by. */
const PART = "data-page-actions-part";

/**
 * Prop types for {@link PageActions} and its parts.
 */
export namespace PageActions {
	/** What the split button shares with its parts. */
	export interface Context {
		/** The id the chevron and the menu share unless they are given their own. */
		menuId: string;
	}

	/** Native `<div>` attributes, with `.Copy`, `.More` and `.Menu` as children. */
	export interface Props extends TagProps<"div"> {}

	/**
	 * Props {@link PageActionsCopy} serializes for hydration, which is why they are a `type`:
	 * `SerializableProps` rejects an interface.
	 */
	export type CopyProps = {
		/** The page's Markdown twin, fetched and copied on press. */
		href: string;
		/** The label shown and announced for two seconds after a copy, such as "Copied". */
		copied: string;
		/** Announced when the copy fails, such as "Could not copy the page". */
		failed: string;
		/** The button's label, such as "Copy page". */
		children?: string;
	};

	/** Native `<button>` attributes; `aria-label` names the menu it opens, such as "More page actions". */
	export interface MoreProps extends Omit<Button.Props, "children"> {}

	/**
	 * Native attributes of the menu's popover; `aria-label` names it, and `id` defaults to the
	 * one the chevron targets.
	 */
	export type MenuProps = Omit<Menu.Props, "id"> & { id?: string };

	/** Native `<a>` attributes, with an optional 16px glyph and a `.LinkText` as children. */
	export interface LinkProps extends Menu.ItemProps {}

	/** Native `<span>` attributes, with a `.LinkTitle` and a `.LinkDescription` as children. */
	export interface LinkTextProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with the destination's name as children. */
	export interface LinkTitleProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with one line on what the destination does with the page. */
	export interface LinkDescriptionProps extends TagProps<"span"> {}
}

/**
 * Renders the split button's row: the halves it is given drawn as one shape, rounded on its
 * outer corners only, with the chevron overlapping the copy half's border so the seam is
 * drawn once. The chevron opens the menu through `popovertarget`, so the menu opens and
 * closes without JavaScript.
 *
 * @param handle Runtime handle carrying the row's props and providing the context.
 * @returns The render function producing the split button's markup.
 * @example
 * <PageActions>
 * 	<PageActions.Copy href="/docs/install.md" copied="Copied" failed="Could not copy">Copy page</PageActions.Copy>
 * 	<PageActions.More aria-label="More page actions" />
 * 	<PageActions.Menu aria-label="More page actions">
 * 		<PageActions.Link href="/docs/install.md">
 * 			<PageActions.LinkText><PageActions.LinkTitle>View as Markdown</PageActions.LinkTitle></PageActions.LinkText>
 * 		</PageActions.Link>
 * 	</PageActions.Menu>
 * </PageActions>
 */
export function PageActions(handle: Handle<PageActions.Props, PageActions.Context>) {
	let menuId = `${handle.id}-menu`;
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ menuId });

		return (
			<div
				{...rest}
				data-slot="page-actions"
				mix={mergeMix(
					[
						attrs({ role: "group" }),
						inlineFlex(),
						items("center"),
						when(`& > [${PART}]:focus-visible`, z(1)),
						when(`&:has(> [${PART}="more"]) > [${PART}="copy"]`, splitCorners("start")),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Reads the split button's context, falling back to an id of the part's own so a part drawn
 * alone still renders.
 *
 * @param handle The part's handle.
 * @returns The id the chevron and menu share.
 */
function readContext<P>(handle: Handle<P>): PageActions.Context {
	let context = handle.context.get(PageActions) as PageActions.Context | undefined;
	return context ?? { menuId: `${handle.id}-menu` };
}

/**
 * The chevron half, which opens the split button's menu through `popovertarget`. It sits
 * after the copy half, overlapping its border by a pixel, rounded on its end corners only.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the chevron.
 * @example <PageActions.More aria-label="More page actions" />
 */
PageActions.More = function PageActionsMore(handle: Handle<PageActions.MoreProps>) {
	return () => {
		let { mix, popovertarget, ...rest } = handle.props;
		let { menuId } = readContext(handle);

		return (
			<Button
				type="button"
				size="sm"
				variant="surface"
				color="neutral"
				{...rest}
				popovertarget={popovertarget ?? menuId}
				data-slot="page-actions-trigger"
				data-page-actions-part="more"
				mix={mergeMix([mis("-1px"), splitCorners("end")], mix)}
			>
				<ChevronDownIcon size={16} aria-hidden="true" />
			</Button>
		);
	};
};

/**
 * The menu of places to take the page, a native popover opening below the chevron's end.
 *
 * @param handle Runtime handle carrying the menu's props.
 * @returns The render function producing the menu.
 */
PageActions.Menu = function PageActionsMenu(handle: Handle<PageActions.MenuProps>) {
	return () => {
		let { id, mix, ...rest } = handle.props;
		let { menuId } = readContext(handle);

		return (
			<Menu
				placement="bottom-end"
				{...rest}
				id={id ?? menuId}
				data-slot="page-actions-menu"
				mix={mergeMix([maxIs("min(20rem, 90vw)")], mix)}
			/>
		);
	};
};

/**
 * One place the menu takes the page. Pass `target="_blank"` and `rel="noopener noreferrer"`
 * for a destination on another site.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the menu item.
 */
PageActions.Link = function PageActionsLink(handle: Handle<PageActions.LinkProps>) {
	return () => <Menu.Item {...handle.props} data-slot="page-actions-link" />;
};

/**
 * The link's words, its name over its description, beside the link's glyph.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the words.
 */
PageActions.LinkText = function PageActionsLinkText(handle: Handle<PageActions.LinkTextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="page-actions-link-text"
				mix={mergeMix([vstack({ gap: 0.5, align: "start" })], mix)}
			/>
		);
	};
};

/**
 * The destination's name, in the medium weight.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name.
 */
PageActions.LinkTitle = function PageActionsLinkTitle(handle: Handle<PageActions.LinkTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span {...rest} data-slot="page-actions-link-title" mix={mergeMix([weight("medium")], mix)} />
		);
	};
};

/**
 * The muted line under a destination's name saying what it does with the page.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the line.
 */
PageActions.LinkDescription = function PageActionsLinkDescription(
	handle: Handle<PageActions.LinkDescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="page-actions-link-description"
				mix={mergeMix([text("xs"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * Client island: the copy half of {@link PageActions}, loaded from the bare
 * `@sdxc/ui/docs/page-actions` specifier. It copies `href`'s body, swaps its glyph and label to
 * the copied state for two seconds and announces it; before hydration it is inert. Its
 * children are the label, and it squares its end corners when a `.More` follows it.
 *
 * @example
 * <PageActionsCopy href="/docs/install.md" copied="Copied" failed="Could not copy">Copy page</PageActionsCopy>
 */
export const PageActionsCopy: EntryComponent<PageActions.CopyProps> = clientEntry(
	"@sdxc/ui/docs/page-actions#PageActionsCopy",
	function PageActionsCopy(handle) {
		return () => {
			let { children, copied, failed, href } = handle.props;

			return (
				<Button
					type="button"
					size="sm"
					variant="surface"
					color="neutral"
					data-slot="page-actions-copy"
					data-page-actions-part="copy"
					mix={[
						shrink(0),
						/**
						 * Each state's glyph and label are drawn together and swapped in one rule, so
						 * the copied state always wins whatever order the stylesheet layers land in.
						 */
						raw({
							"& [data-state]": { display: "inline-flex", alignItems: "center" },
							'& [data-state="copied"]': { display: "none" },
							'&[data-copied] [data-state="idle"]': { display: "none" },
							'&[data-copied] [data-state="copied"]': { display: "inline-flex" },
						}),
						copyFromUrl(href, failed),
						copyFeedback(copied),
					]}
				>
					<span data-state="idle" mix={[raw({ gap: "0.375rem" })]}>
						<CopyIcon size={16} aria-hidden="true" />
						{children}
					</span>
					<span data-state="copied" mix={[raw({ gap: "0.375rem" })]}>
						<CheckIcon size={16} aria-hidden="true" mix={[fg("success")]} />
						{copied}
					</span>
					<span role="status" mix={[visuallyHidden()]} />
				</Button>
			);
		};
	},
);

/**
 * The copy half of the split button, the {@link PageActionsCopy} island; written first, it
 * squares the corners it shares with a `.More` after it.
 */
PageActions.Copy = PageActionsCopy;

/**
 * Rounds one half of the split button on its outer corners only, through the radius
 * variable `Button` draws from, so the two halves read as one shape whatever order the
 * stylesheet layers land in; right-to-left text mirrors which corners are outer.
 *
 * @param half Which half this button is, in reading order.
 */
function splitCorners(half: "start" | "end") {
	let left = `${RADIUS} 0 0 ${RADIUS}`;
	let right = `0 ${RADIUS} ${RADIUS} 0`;
	return raw({
		"--ui-button-radius": half === "start" ? left : right,
		"&:dir(rtl)": { "--ui-button-radius": half === "start" ? right : left },
	});
}
