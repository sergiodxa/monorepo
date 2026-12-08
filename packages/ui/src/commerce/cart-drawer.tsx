/**
 * The bag a shop slides in from the side: the lines, a note such as a free-shipping meter, the
 * subtotal and the way to checkout, in a drawer the header's bag link opens. The link goes to
 * the cart page without script, and opens the drawer in place once the page has hydrated.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ShoppingBagIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";

import { Drawer } from "../components/drawer.js";
import { LinkButton } from "../components/link-button.js";

/** Prop types for {@link CartDrawer}, its parts and {@link CartDrawer.Trigger}. */
export namespace CartDrawer {
	/** Props accepted by {@link CartDrawer}; the host is the drawer's `<dialog>`. */
	export interface Props {
		/** The dialog's id, which {@link CartDrawer.Trigger} names as its `drawer`. */
		id: string;
		/** The close button's accessible name, such as "Close bag". */
		closeLabel: string;
		/** The parts: `.Title`, then `.Lines` and `.Footer`, or `.Empty` for an empty bag. */
		children?: RemixNode;
	}

	/** What the drawer shares with its parts. */
	export interface Context {
		/** The id `.Title` takes, which names the dialog. */
		titleId: string;
	}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native heading attribute. */
	export interface TitleProps extends Drawer.TitleProps {}

	/** Every native `<a>` attribute; `href` is where it leads. */
	export type LinkProps = TagProps<"a"> & {
		href: string;
	};

	/** Props accepted by {@link CartDrawer.Trigger}; the host is an `<a>` named by `label` and `count`. */
	export interface TriggerProps extends Pick<TagProps<"a">, "id" | "mix" | "title"> {
		/** The id of the {@link CartDrawer} it opens. */
		drawer: string;
		/** The cart page, followed when the drawer is absent or the page has no script. */
		href: string;
		/** How many items the bag holds; the badge hides at zero. */
		count: number;
		/** The link's name, such as "Bag"; the count is appended for assistive tech. */
		label: string;
		/** Appended to the name with `{n}` for the count. @default "{n} items" */
		countLabel?: string;
	}

	/** Props {@link CartDrawerLive} serializes for hydration. */
	export type LiveProps = Record<never, never>;
}

/** Whether a click asks for the link's page somewhere else: a new tab, window or download. */
function opensElsewhere(event: MouseEvent, link: HTMLAnchorElement): boolean {
	return (
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey ||
		(link.target !== "" && link.target !== "_self")
	);
}

/**
 * Opens the drawer a bag link names instead of following it. One listener on the document
 * serves every bag link on the page, and a click another listener already took is left alone,
 * so several triggers never open the drawer twice. A link whose drawer is missing navigates.
 */
export const CartDrawerLive: EntryComponent<CartDrawer.LiveProps> = clientEntry(
	"@sdxc/ui/commerce/cart-drawer#CartDrawerLive",
	function CartDrawerLive(handle: Handle<CartDrawer.LiveProps>) {
		handle.queueTask(() => {
			if (handle.signal.aborted) return;
			document.addEventListener(
				"click",
				(event) => {
					if (event.defaultPrevented || !(event.target instanceof Element)) return;
					let link = event.target.closest<HTMLAnchorElement>("a[data-cart-drawer]");
					if (link === null || opensElsewhere(event, link)) return;
					let dialog = document.getElementById(link.dataset.cartDrawer ?? "");
					if (!(dialog instanceof HTMLDialogElement)) return;
					event.preventDefault();
					if (!dialog.open) dialog.showModal();
				},
				{ signal: handle.signal },
			);
		});
		return () => <span hidden data-slot="cart-drawer-live" />;
	},
);

/** What a part reads when no drawer surrounds it. */
const DEFAULT_CONTEXT: CartDrawer.Context = { titleId: "cart-drawer-title" };

/**
 * Renders the drawer docked to the right edge with its close button first in focus order, stacking the parts it
 * is given: the `.Title` bar, the `.Lines` scrolling under it and the `.Footer` pinned at
 * the bottom, or an `.Empty` message in their place while the bag holds nothing.
 *
 * @example
 * <CartDrawer id="bag" closeLabel="Close bag">
 * 	<CartDrawer.Title>Your bag</CartDrawer.Title>
 * 	<CartDrawer.Lines><ul>…</ul></CartDrawer.Lines>
 * 	<CartDrawer.Footer>
 * 		<CartDrawer.Subtotal><span>Subtotal</span><span>€48.00</span></CartDrawer.Subtotal>
 * 		<CartDrawer.Checkout href="/checkout">Checkout</CartDrawer.Checkout>
 * 		<CartDrawer.ViewCart href="/cart">View bag</CartDrawer.ViewCart>
 * 	</CartDrawer.Footer>
 * </CartDrawer>
 */
export function CartDrawer(handle: Handle<CartDrawer.Props, CartDrawer.Context>) {
	return () => {
		let { children, closeLabel, id } = handle.props;
		let titleId = `${id}-title`;
		handle.context.set({ titleId });
		return (
			<Drawer
				id={id}
				placement="right"
				closedby="any"
				aria-labelledby={titleId}
				data-cart-drawer-panel=""
				mix={[
					raw({
						inlineSize: "min(26rem, 100vw)",
						maxInlineSize: "100vw",
						gap: "0",
						padding: "0",
					}),
				]}
			>
				<Drawer.Close commandfor={id} aria-label={closeLabel} />
				{children}
			</Drawer>
		);
	};
}

/**
 * The drawer's heading bar, which names the dialog.
 *
 * @example <CartDrawer.Title>Your bag</CartDrawer.Title>
 */
CartDrawer.Title = function CartDrawerTitle(handle: Handle<CartDrawer.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context =
			(handle.context.get(CartDrawer) as CartDrawer.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<Drawer.Header
				data-slot="cart-drawer-header"
				mix={[
					raw({
						paddingBlock: "1.25rem 1rem",
						paddingInline: "1.25rem 3.5rem",
						textAlign: "start",
						borderBlockEnd: "1px solid var(--ui-neutral-border)",
					}),
				]}
			>
				<Drawer.Title id={context.titleId} data-slot="cart-drawer-title" {...rest} mix={mix} />
			</Drawer.Header>
		);
	};
};

/** The lines, usually a `<ul>` of `CartLine`, scrolling between the title and the footer. */
CartDrawer.Lines = function CartDrawerLines(handle: Handle<CartDrawer.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="cart-drawer-lines"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flex: "1 1 auto",
							minBlockSize: "0",
							overflowY: "auto",
							overscrollBehavior: "contain",
							paddingInline: "1.25rem",
							"& > ul": { margin: "0", padding: "0", listStyle: "none" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** What an empty bag says, centred in muted type where the lines would be. */
CartDrawer.Empty = function CartDrawerEmpty(handle: Handle<CartDrawer.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="cart-drawer-empty"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flex: "1 1 auto",
							paddingBlock: "2.5rem",
							paddingInline: "1.25rem",
							textAlign: "center",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The tinted band at the drawer's foot, stacking a note, the subtotal and the links. */
CartDrawer.Footer = function CartDrawerFooter(handle: Handle<CartDrawer.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="cart-drawer-footer"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "0.75rem",
							padding: "1rem 1.25rem 1.25rem",
							borderBlockStart: "1px solid var(--ui-neutral-border)",
							backgroundColor: "var(--ui-neutral-bg-tint, transparent)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A line above the subtotal, such as a free-shipping meter. */
CartDrawer.Note = function CartDrawerNote(handle: Handle<CartDrawer.DivProps>) {
	return () => <div data-slot="cart-drawer-note" {...handle.props} />;
};

/**
 * The subtotal row: its label and figure pushed to either end, in tabular figures.
 *
 * @example <CartDrawer.Subtotal><span>Subtotal</span><span>€48.00</span></CartDrawer.Subtotal>
 */
CartDrawer.Subtotal = function CartDrawerSubtotal(handle: Handle<CartDrawer.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="cart-drawer-subtotal"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							justifyContent: "space-between",
							alignItems: "baseline",
							gap: "1rem",
							fontWeight: "650",
							color: "var(--ui-neutral-fg-emphasis)",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The way to checkout, a large full-width button link. */
CartDrawer.Checkout = function CartDrawerCheckout(handle: Handle<CartDrawer.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<LinkButton
				data-slot="cart-drawer-checkout"
				{...rest}
				size="lg"
				mix={mergeMix([raw({ inlineSize: "100%" })], mix)}
			/>
		);
	};
};

/** A quiet underlined link to the cart page, centred under the checkout button. */
CartDrawer.ViewCart = function CartDrawerViewCart(handle: Handle<CartDrawer.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="cart-drawer-view-cart"
				{...rest}
				mix={mergeMix(
					[
						raw({
							justifySelf: "center",
							fontSize: "0.875rem",
							color: "var(--ui-neutral-fg)",
							textDecoration: "underline",
							textUnderlineOffset: "0.2em",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the header's bag link: an icon with a count badge, named "Bag, 2 items" for
 * assistive tech. It follows `href` until {@link CartDrawerLive} runs, then opens the drawer
 * in place when that drawer is on the page.
 *
 * @example <CartDrawer.Trigger drawer="bag" href="/cart" count={2} label="Bag" />
 */
CartDrawer.Trigger = function CartDrawerTrigger(handle: Handle<CartDrawer.TriggerProps>) {
	return () => {
		let { count, countLabel = "{n} items", drawer, href, label, mix, ...rest } = handle.props;
		let name = `${label}, ${countLabel.replace("{n}", String(count))}`;
		return (
			<>
				<a
					{...rest}
					href={href}
					aria-label={name}
					aria-haspopup="dialog"
					data-cart-drawer={drawer}
					data-slot="cart-drawer-trigger"
					mix={mergeMix(
						[
							raw({
								position: "relative",
								display: "inline-grid",
								placeItems: "center",
								inlineSize: "2.75rem",
								blockSize: "2.75rem",
								borderRadius: "999px",
								color: "var(--ui-neutral-fg-emphasis)",
								"& > svg": { inlineSize: "1.375rem", blockSize: "1.375rem" },
								"&:hover": { backgroundColor: "var(--ui-neutral-bg-tint-hover)" },
								"&:focus-visible": {
									outline: "2px solid var(--ui-brand-ring)",
									outlineOffset: "2px",
								},
							}),
						],
						mix,
					)}
				>
					<ShoppingBagIcon aria-hidden="true" />
					{count > 0 ? (
						<span
							data-slot="cart-drawer-count"
							aria-hidden="true"
							mix={[
								raw({
									position: "absolute",
									insetBlockStart: "0.125rem",
									insetInlineEnd: "0.0625rem",
									minInlineSize: "1.125rem",
									blockSize: "1.125rem",
									paddingInline: "0.3125rem",
									boxSizing: "border-box",
									borderRadius: "999px",
									display: "grid",
									placeItems: "center",
									fontSize: "0.6875rem",
									fontWeight: "700",
									lineHeight: "1",
									fontVariantNumeric: "tabular-nums",
									color: "var(--ui-brand-fg-on-solid)",
									backgroundColor: "var(--ui-brand-bg-solid)",
								}),
							]}
						>
							{count > 99 ? "99+" : String(count)}
						</span>
					) : null}
				</a>
				<CartDrawerLive />
			</>
		);
	};
};
