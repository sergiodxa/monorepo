/**
 * The dialog an item opens before it goes in the cart, as parts: its picture, name and
 * description, its option groups, a quantity and an add button carrying the running price. It
 * is a native `<dialog>`, a sheet from the bottom on a phone and centred from a tablet up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { XIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { OptionsLive } from "./option-group.js";

/** From here the dialog is centred rather than a bottom sheet. */
const WIDE = "(min-width: 48rem)";

/** What a part reads when no dialog surrounds it. */
const DEFAULT_CONTEXT: ItemOptionsDialog.Context = { titleId: "item-options-title" };

/** The ring a focused control in the dialog draws. */
function focusRing(offset = "2px") {
	return when(
		"&:focus-visible",
		raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: offset }),
	);
}

/** Prop types for {@link ItemOptionsDialog} and its parts. */
export namespace ItemOptionsDialog {
	/** Props accepted by {@link ItemOptionsDialog}. */
	export interface Props {
		/** The dialog's id, which the item's button names with `commandfor`. */
		id: string;
		/** Where the form posts. */
		action: string;
		/** The item's base price in minor units, which the running total starts from. */
		base: number;
		/** The ISO 4217 code totals are written in. */
		currency: string;
		locale?: string;
		/** Hidden fields the post carries, such as the item id and the page to return to. */
		fields?: Record<string, string>;
		/** The close button's accessible name, such as "Close". */
		closeLabel: string;
		/** The parts: a `.Body` that scrolls, then a `.Footer` that stays in view. */
		children?: RemixNode;
	}

	/** What the dialog shares with its parts. */
	export interface Context {
		/** The id `.Title` takes, which names the dialog. */
		titleId: string;
	}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute, plus the colour behind the picture. */
	export interface MediaProps extends TagProps<"div"> {
		/** Any CSS colour behind the picture. */
		background?: string;
	}

	/** Every native `<h2>` attribute. */
	export interface TitleProps extends TagProps<"h2"> {}

	/** Every native `<p>` attribute. */
	export interface TextProps extends TagProps<"p"> {}

	/** Props accepted by {@link ItemOptionsDialog.Quantity}; the children are its label. */
	export interface QuantityProps extends Omit<TagProps<"label">, "name"> {
		/** @default "qty" */
		name?: string;
		/** @default 20 */
		max?: number;
	}

	/** Every native `<button>` attribute; `disabled` keeps the item from being added. */
	export interface SubmitProps extends TagProps<"button"> {}

	/** Every native `<span>` attribute; the children are the total before any pick. */
	export interface TotalProps extends TagProps<"span"> {}
}

/**
 * Renders the dialog with its close button over the top corner, its form and its
 * {@link OptionsLive} island. Without script the form still posts every pick; the total
 * shows the base price until the server prices it.
 *
 * @example
 * <ItemOptionsDialog id="item-tacos" action="/cart/add" base={1150} currency="USD" closeLabel="Close">
 * 	<ItemOptionsDialog.Body>
 * 		<ItemOptionsDialog.Media />
 * 		<ItemOptionsDialog.Content>
 * 			<ItemOptionsDialog.Header><ItemOptionsDialog.Title>Al pastor trio</ItemOptionsDialog.Title></ItemOptionsDialog.Header>
 * 			<OptionGroup name="tortilla" required>…</OptionGroup>
 * 		</ItemOptionsDialog.Content>
 * 	</ItemOptionsDialog.Body>
 * 	<ItemOptionsDialog.Footer>
 * 		<ItemOptionsDialog.Submit>Add to cart<ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total></ItemOptionsDialog.Submit>
 * 	</ItemOptionsDialog.Footer>
 * </ItemOptionsDialog>
 */
export function ItemOptionsDialog(
	handle: Handle<ItemOptionsDialog.Props, ItemOptionsDialog.Context>,
) {
	return () => {
		let { action, base, children, closeLabel, currency, fields = {}, id, locale } = handle.props;
		let formId = `${id}-form`;
		let titleId = `${id}-title`;
		handle.context.set({ titleId });
		return (
			<dialog
				id={id}
				closedby="any"
				aria-labelledby={titleId}
				data-slot="item-options-dialog"
				mix={[
					raw({
						inlineSize: "100%",
						maxInlineSize: "100%",
						maxBlockSize: "92dvh",
						margin: "auto auto 0",
						padding: "0",
						border: "0",
						borderRadius: "1.25rem 1.25rem 0 0",
						color: "var(--ui-neutral-fg)",
						backgroundColor: "var(--ui-bg-raised, var(--ui-bg))",
						boxShadow: "0 -12px 40px -12px rgb(0 0 0 / 0.35)",
						overflow: "hidden",
						"&::backdrop": { backgroundColor: "rgb(10 6 8 / 0.5)", backdropFilter: "blur(2px)" },
						"&[open]": { display: "flex", flexDirection: "column" },
						"@keyframes ui-item-options-in": {
							from: { translate: "0 2rem", opacity: "0" },
							to: { translate: "0 0", opacity: "1" },
						},
						"&[open]:modal": {
							animation: "ui-item-options-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1)",
						},
						[`@media ${WIDE}`]: {
							inlineSize: "min(34rem, calc(100vw - 2rem))",
							maxBlockSize: "min(88dvh, 52rem)",
							margin: "auto",
							borderRadius: "1.25rem",
						},
					}),
					motionReduce(raw({ "&[open]:modal": { animation: "none" } })),
				]}
			>
				<button
					type="button"
					commandfor={id}
					command="close"
					aria-label={closeLabel}
					data-slot="item-options-close"
					mix={[
						raw({
							position: "absolute",
							zIndex: "1",
							insetBlockStart: "0.75rem",
							insetInlineEnd: "0.75rem",
							display: "grid",
							placeItems: "center",
							inlineSize: "2.5rem",
							blockSize: "2.5rem",
							padding: "0",
							border: "0",
							borderRadius: "999px",
							color: "oklch(0.25 0.02 40)",
							backgroundColor: "rgb(255 255 255 / 0.85)",
							cursor: "pointer",
						}),
						focusRing(),
					]}
				>
					<XIcon aria-hidden="true" size={18} />
				</button>
				<form
					id={formId}
					method="post"
					action={action}
					data-base={String(base)}
					mix={[
						raw({ display: "flex", flexDirection: "column", flex: "1 1 auto", minBlockSize: "0" }),
					]}
				>
					{Object.entries(fields).map(([name, value]) => (
						<input type="hidden" name={name} value={value} />
					))}
					{children}
				</form>
				<OptionsLive form={formId} currency={currency} locale={locale} />
			</dialog>
		);
	};
}

/** The part of the dialog that scrolls: the picture band and the content under it. */
ItemOptionsDialog.Body = function ItemOptionsDialogBody(
	handle: Handle<ItemOptionsDialog.DivProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-body"
				{...rest}
				mix={mergeMix(
					[raw({ flex: "1 1 auto", overflowY: "auto", overscrollBehavior: "contain" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The tinted band across the top: an 11rem stage for the item's picture, or with no
 * children a 3.5rem strip that seats the close button.
 *
 * @example <ItemOptionsDialog.Media background="#f6e7c8"><img src="/tacos.svg" alt="" /></ItemOptionsDialog.Media>
 */
ItemOptionsDialog.Media = function ItemOptionsDialogMedia(
	handle: Handle<ItemOptionsDialog.MediaProps>,
) {
	return () => {
		let { background, children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-media"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							placeItems: "center",
							minBlockSize: children === undefined ? "3.5rem" : "11rem",
							backgroundColor: background ?? "var(--ui-neutral-bg-tint)",
							"& > *": { inlineSize: "9rem" },
						}),
					],
					mix,
				)}
			>
				{children === undefined ? null : <span>{children}</span>}
			</div>
		);
	};
};

/** The padded column under the band: the `.Header`, the option groups and the `.Quantity`. */
ItemOptionsDialog.Content = function ItemOptionsDialogContent(
	handle: Handle<ItemOptionsDialog.DivProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-content"
				{...rest}
				mix={mergeMix(
					[raw({ display: "grid", gap: "1.5rem", padding: "1.25rem 1.25rem 1.5rem" })],
					mix,
				)}
			/>
		);
	};
};

/** The item's heading block, stacking its `.Title`, `.Description` and `.Price` tightly. */
ItemOptionsDialog.Header = function ItemOptionsDialogHeader(
	handle: Handle<ItemOptionsDialog.DivProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-header"
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.375rem" })], mix)}
			/>
		);
	};
};

/** The item's name, which names the dialog. */
ItemOptionsDialog.Title = function ItemOptionsDialogTitle(
	handle: Handle<ItemOptionsDialog.TitleProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context =
			(handle.context.get(ItemOptionsDialog) as ItemOptionsDialog.Context | undefined) ??
			DEFAULT_CONTEXT;
		return (
			<h2
				id={context.titleId}
				data-slot="item-options-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "1.375rem",
							fontWeight: "800",
							letterSpacing: "-0.02em",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			>
				{children}
			</h2>
		);
	};
};

/** What the item is, in running text under its name. */
ItemOptionsDialog.Description = function ItemOptionsDialogDescription(
	handle: Handle<ItemOptionsDialog.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="item-options-description"
				{...rest}
				mix={mergeMix([raw({ margin: "0", lineHeight: "1.5" })], mix)}
			/>
		);
	};
};

/** The item's price in a row with anything beside it, such as dietary badges. */
ItemOptionsDialog.Price = function ItemOptionsDialogPrice(
	handle: Handle<ItemOptionsDialog.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="item-options-price"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							margin: "0",
							fontWeight: "650",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A quantity field the running total multiplies by; without it the item is added one at a
 * time. Put a `<span data-options-qty>1</span>` in `.Submit` to show the quantity live.
 *
 * @example <ItemOptionsDialog.Quantity max={20}>Quantity</ItemOptionsDialog.Quantity>
 */
ItemOptionsDialog.Quantity = function ItemOptionsDialogQuantity(
	handle: Handle<ItemOptionsDialog.QuantityProps>,
) {
	return () => {
		let { children, max = 20, mix, name = "qty", ...rest } = handle.props;
		return (
			<label
				data-slot="item-options-quantity"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "1rem",
						}),
					],
					mix,
				)}
			>
				<span mix={[raw({ fontWeight: "750", color: "var(--ui-neutral-fg-emphasis)" })]}>
					{children}
				</span>
				<input
					type="number"
					name={name}
					value="1"
					min="1"
					max={String(max)}
					inputmode="numeric"
					data-options-qty-field=""
					mix={[
						raw({
							inlineSize: "5rem",
							blockSize: "2.5rem",
							paddingInline: "0.75rem",
							boxSizing: "border-box",
							border: "1px solid var(--ui-neutral-border)",
							borderRadius: "0.75rem",
							font: "inherit",
							fontWeight: "700",
							textAlign: "center",
							color: "var(--ui-neutral-fg-emphasis)",
							backgroundColor: "var(--ui-bg)",
						}),
						when(
							"&:focus",
							raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "1px" }),
						),
					]}
				/>
			</label>
		);
	};
};

/** The band under the scrolling body that stays in view: a `.Notice` and the `.Submit`. */
ItemOptionsDialog.Footer = function ItemOptionsDialogFooter(
	handle: Handle<ItemOptionsDialog.DivProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-footer"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "0.625rem",
							padding: "0.875rem 1.25rem calc(0.875rem + env(safe-area-inset-bottom, 0px))",
							borderBlockStart: "1px solid var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A note above the add button, such as a warning that the cart will be replaced. */
ItemOptionsDialog.Notice = function ItemOptionsDialogNotice(
	handle: Handle<ItemOptionsDialog.DivProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="item-options-notice"
				{...rest}
				mix={mergeMix([raw({ fontSize: "0.875rem", lineHeight: "1.4" })], mix)}
			/>
		);
	};
};

/**
 * The add button on one line, its words at the start with their spaces kept and a `.Total`
 * pushed to the end. `disabled` keeps the item from being added, such as while the shop is closed.
 */
ItemOptionsDialog.Submit = function ItemOptionsDialogSubmit(
	handle: Handle<ItemOptionsDialog.SubmitProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<button
				type="submit"
				data-slot="item-options-submit"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							whiteSpace: "pre",
							inlineSize: "100%",
							blockSize: "3.25rem",
							paddingInline: "1.25rem",
							border: "0",
							borderRadius: "999px",
							font: "inherit",
							fontSize: "1rem",
							fontWeight: "750",
							color: "var(--ui-brand-fg-on-solid, white)",
							backgroundColor: "var(--ui-brand-bg-solid)",
							cursor: "pointer",
						}),
						when(
							"&:hover",
							raw({
								backgroundColor: "var(--ui-brand-bg-solid-hover, var(--ui-brand-bg-solid))",
							}),
						),
						focusRing(),
						when("&:disabled", raw({ opacity: "0.5", cursor: "not-allowed" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The running total at the add button's end, rewritten by {@link OptionsLive} as picks and
 * the quantity change; its children are the total before any pick, already formatted.
 *
 * @example <ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total>
 */
ItemOptionsDialog.Total = function ItemOptionsDialogTotal(
	handle: Handle<ItemOptionsDialog.TotalProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="item-options-total"
				{...rest}
				data-options-total=""
				mix={mergeMix(
					[
						raw({
							marginInlineStart: "auto",
							paddingInlineStart: "1rem",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
