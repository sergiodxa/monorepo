/**
 * The list a keyboard-shortcuts panel shows: a native `<dl>` pairing each action with the
 * key caps that run it, laid out in two columns so every key lands on one vertical line
 * and the list reads down that line instead of across ragged hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { mergeMix } from "@sdxc/u/general";
import { contents, flex, gap, grid, gridTemplate, items, justify } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { pretty, text, weight } from "@sdxc/u/typography";

import { Keyboard } from "../components/keyboard.js";

/**
 * Prop types for {@link ShortcutList} and its compound parts.
 */
export namespace ShortcutList {
	/**
	 * Props accepted by {@link ShortcutList}.
	 */
	export interface Props extends TagProps<"dl"> {
		/** One {@link ShortcutList.Item} per binding, in the order the panel lists them. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link ShortcutList.Item}.
	 */
	export interface ItemProps extends TagProps<"div"> {
		/** A {@link ShortcutList.Action} and its {@link ShortcutList.Keys}. */
		children: RemixNode;
	}

	/** Every native `<dt>` attribute. */
	export interface ActionProps extends TagProps<"dt"> {}

	/** Every native `<dd>` attribute. */
	export interface KeysProps extends TagProps<"dd"> {}

	/** Every native `<kbd>` attribute. */
	export interface KeyProps extends TagProps<"kbd"> {}
}

/**
 * Renders the list's host `<dl>`, a two-column grid whose first column takes the actions
 * and whose second sizes itself to the widest run of caps.
 *
 * @param handle Runtime handle carrying the host `<dl>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <ShortcutList>
 * 	<ShortcutList.Item>
 * 		<ShortcutList.Action>{t("openSearch")}</ShortcutList.Action>
 * 		<ShortcutList.Keys>
 * 			{keyComboGlyphs("mod+k", apple).map((key) => <ShortcutList.Key>{key}</ShortcutList.Key>)}
 * 		</ShortcutList.Keys>
 * 	</ShortcutList.Item>
 * </ShortcutList>
 */
export function ShortcutList(handle: Handle<ShortcutList.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<dl
				{...rest}
				data-slot="shortcut-list"
				mix={mergeMix(
					[m(0), grid(), gap(2, 4), items("center"), gridTemplate({ columns: "1fr auto" })],
					mix,
				)}
			>
				{children}
			</dl>
		);
	};
}

/**
 * Renders one binding: its {@link ShortcutList.Action} and {@link ShortcutList.Keys}. The
 * wrapping `<div>` lays out as its children, so both cells join the list's own grid.
 *
 * @param handle Runtime handle carrying the wrapping `<div>`'s props.
 * @returns The render function producing the binding's markup.
 */
ShortcutList.Item = function ShortcutListItem(handle: Handle<ShortcutList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div {...rest} data-slot="shortcut" mix={mergeMix(contents(), mix)} />;
	};
};

/**
 * What pressing the keys does, in the list's first column.
 *
 * @param handle Runtime handle carrying the host `<dt>`'s props.
 * @returns The render function producing the action.
 * @example <ShortcutList.Action>{t("openSearch")}</ShortcutList.Action>
 */
ShortcutList.Action = function ShortcutListAction(handle: Handle<ShortcutList.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dt
				data-slot="shortcut-action"
				{...rest}
				mix={mergeMix([text("sm"), fg("neutral"), pretty()], mix)}
			/>
		);
	};
};

/**
 * The caps to press, in press order, end-aligned in the list's second column.
 *
 * @param handle Runtime handle carrying the host `<dd>`'s props.
 * @returns The render function producing the caps.
 */
ShortcutList.Keys = function ShortcutListKeys(handle: Handle<ShortcutList.KeysProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dd
				data-slot="shortcut-keys"
				{...rest}
				mix={mergeMix([m(0), flex(), gap(1), items("center"), justify("end")], mix)}
			/>
		);
	};
};

/**
 * One cap, already the glyph to print: a combo formatted for the reader's keyboard by
 * `keyComboGlyphs()`, or a bare character.
 *
 * @param handle Runtime handle carrying the host `<kbd>`'s props.
 * @returns The render function producing the cap.
 * @example <ShortcutList.Key>⌘</ShortcutList.Key>
 */
ShortcutList.Key = function ShortcutListKey(handle: Handle<ShortcutList.KeyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <Keyboard {...rest} mix={[m(0), weight("medium"), mix]} />;
	};
};
