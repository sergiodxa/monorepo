/**
 * An item on a menu as one card of parts: its name, a two-line description, its price and
 * tags beside its picture, with a round + at its end corner. The whole card is a button that
 * opens the item's options dialog through Invoker Commands, so it opens without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { PlusIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** The marker attribute the card's layout selects its parts by. */
const PART = "data-menu-item-card-part";

/** Prop types for {@link MenuItemCard} and its parts. */
export namespace MenuItemCard {
	/** Props accepted by {@link MenuItemCard}; the host is a `<button>`. */
	export interface Props {
		/** The id of the dialog the card opens. */
		dialog: string;
		/** Hides the + when the item cannot be added now; the card still opens its details. */
		unavailable?: boolean;
		children?: RemixNode;
	}

	/** What the card shares with its parts. */
	export interface Context {
		unavailable: boolean;
	}

	/** Every native `<span>` attribute. */
	export interface TextProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute, plus the colour behind the picture. */
	export interface MediaProps extends TagProps<"span"> {
		/** Any CSS colour behind the picture. */
		background?: string;
	}
}

/**
 * Renders the card. The text parts stack in the order written in the first column and a
 * `.Media` takes a 6.5rem column at the end; a round + sits over the picture's corner, or at
 * the card's own without one. The card fills its grid cell, so a row of cards lines up.
 *
 * @example
 * <MenuItemCard dialog="item-tacos">
 * 	<MenuItemCard.Name>Al pastor trio</MenuItemCard.Name>
 * 	<MenuItemCard.Description>Spit-roasted pork, pineapple</MenuItemCard.Description>
 * 	<MenuItemCard.Meta><MenuItemCard.Price>$11.50</MenuItemCard.Price></MenuItemCard.Meta>
 * 	<MenuItemCard.Media><img src="/tacos.svg" alt="" /></MenuItemCard.Media>
 * </MenuItemCard>
 */
export function MenuItemCard(handle: Handle<MenuItemCard.Props, MenuItemCard.Context>) {
	return () => {
		let { children, dialog, unavailable = false } = handle.props;
		handle.context.set({ unavailable });
		return (
			<button
				type="button"
				commandfor={dialog}
				command="show-modal"
				aria-haspopup="dialog"
				data-slot="menu-item-card"
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "minmax(0, 1fr)",
						gridTemplateRows: "auto auto auto minmax(0, 1fr)",
						alignContent: "start",
						columnGap: "1rem",
						inlineSize: "100%",
						blockSize: "100%",
						padding: "1rem",
						boxSizing: "border-box",
						border: "0",
						borderRadius: "var(--ui-radius-lg, 1rem)",
						font: "inherit",
						textAlign: "start",
						color: "inherit",
						backgroundColor: "var(--ui-bg-raised, var(--ui-bg))",
						boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
						cursor: "pointer",
						transition: "box-shadow 160ms ease",
						[`&:has(> [${PART}=add])`]: { gridTemplateColumns: "minmax(0, 1fr) auto" },
						[`&:has(> [${PART}=media])`]: { gridTemplateColumns: "minmax(0, 1fr) 6.5rem" },
						[`& > [${PART}=text]`]: { gridColumn: "1", minInlineSize: "0" },
						[`& > [${PART}=text] ~ [${PART}=text]`]: { marginBlockStart: "0.3125rem" },
						[`& > [${PART}=media]`]: { gridColumn: "2", gridRow: "1 / -1" },
						[`& > [${PART}=add]`]: { gridColumn: "2", gridRow: "1 / -1" },
						[`&:has(> [${PART}=media]) > [${PART}=add]`]: { display: "none" },
					}),
					when(
						"&:hover",
						raw({
							boxShadow:
								"inset 0 0 0 1px var(--ui-neutral-border-strong, var(--ui-neutral-fg-muted))",
						}),
					),
					when(
						"&:focus-visible",
						raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
					),
					when(":target > &", raw({ boxShadow: "inset 0 0 0 2px var(--ui-brand-ring)" })),
					motionReduce(raw({ transition: "none" })),
				]}
			>
				{children}
				{unavailable ? null : (
					<span
						aria-hidden="true"
						data-menu-item-card-part="add"
						mix={raw({
							alignSelf: "end",
							marginInlineEnd: "-0.375rem",
							marginBlockEnd: "-0.375rem",
						})}
					>
						<AddMark />
					</span>
				)}
			</button>
		);
	};
}

/** The round + that says the card adds its item. */
function AddMark() {
	return () => (
		<span
			aria-hidden="true"
			data-slot="menu-item-card-add"
			mix={raw({
				display: "grid",
				placeItems: "center",
				inlineSize: "2.25rem",
				blockSize: "2.25rem",
				borderRadius: "999px",
				color: "var(--ui-neutral-fg-emphasis)",
				backgroundColor: "var(--ui-bg-raised, var(--ui-bg))",
				boxShadow: "0 0 0 1px var(--ui-neutral-border), 0 4px 10px -4px rgb(0 0 0 / 0.3)",
			})}
		>
			<PlusIcon size={18} />
		</span>
	);
}

/** The item's name in bold. */
MenuItemCard.Name = function MenuItemCardName(handle: Handle<MenuItemCard.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="menu-item-card-name"
				{...rest}
				data-menu-item-card-part="text"
				mix={mergeMix(
					[raw({ fontSize: "1rem", fontWeight: "700", color: "var(--ui-neutral-fg-emphasis)" })],
					mix,
				)}
			/>
		);
	};
};

/** What the item is, clamped to two muted lines. */
MenuItemCard.Description = function MenuItemCardDescription(
	handle: Handle<MenuItemCard.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="menu-item-card-description"
				{...rest}
				data-menu-item-card-part="text"
				mix={mergeMix(
					[
						raw({
							display: "-webkit-box",
							WebkitLineClamp: "2",
							WebkitBoxOrient: "vertical",
							overflow: "hidden",
							fontSize: "0.875rem",
							lineHeight: "1.45",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A wrapping row under the description: the `.Price`, then tags such as "Popular". */
MenuItemCard.Meta = function MenuItemCardMeta(handle: Handle<MenuItemCard.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="menu-item-card-meta"
				{...rest}
				data-menu-item-card-part="text"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							gap: "0.5rem",
							paddingBlockStart: "0.25rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The price as the reader sees it, such as "$11.50" or "From $11.50", in tabular figures. */
MenuItemCard.Price = function MenuItemCardPrice(handle: Handle<MenuItemCard.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="menu-item-card-price"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontWeight: "650",
							fontVariantNumeric: "tabular-nums",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The item's picture on `background`, with a round + over its corner unless the card is
 * `unavailable`.
 *
 * @example <MenuItemCard.Media background="#f6e7c8"><img src="/tacos.svg" alt="" /></MenuItemCard.Media>
 */
MenuItemCard.Media = function MenuItemCardMedia(handle: Handle<MenuItemCard.MediaProps>) {
	return () => {
		let { background, children, mix, ...rest } = handle.props;
		let context = handle.context.get(MenuItemCard) as MenuItemCard.Context | undefined;
		let unavailable = context?.unavailable ?? false;
		return (
			<span
				data-slot="menu-item-card-media"
				{...rest}
				data-menu-item-card-part="media"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							alignSelf: "start",
							inlineSize: "6.5rem",
							blockSize: "6.5rem",
							padding: "0.5rem",
							boxSizing: "border-box",
							borderRadius: "0.875rem",
							backgroundColor: background ?? "var(--ui-neutral-bg-tint)",
						}),
					],
					mix,
				)}
			>
				{children}
				{unavailable ? null : (
					<span
						mix={raw({
							position: "absolute",
							insetInlineEnd: "-0.375rem",
							insetBlockEnd: "-0.375rem",
						})}
					>
						<AddMark />
					</span>
				)}
			</span>
		);
	};
};
