/**
 * A usage-pricing calculator that needs no script: a GET form of the reader's numbers
 * beside the bill the server printed for them. In live mode the bill is a named frame that an
 * island re-requests as the reader types, and without script the form still submits by GET.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry, Frame } from "@remix-run/component";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, hidden } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";

import { Button } from "../components/button.js";
import { landingCtaChrome, landingSurface } from "../styles/landing.js";

import { usageEstimateLive } from "./mixins/usage-estimate-live.js";

/** Container the card declares, which its two columns query. */
const CONTAINER_NAME = "ui-usage-estimate";

/** Milliseconds of quiet after the last input before a live bill is re-requested. */
const DEFAULT_DELAY = 250;

/**
 * Prop types for {@link UsageEstimate} and its parts.
 */
export namespace UsageEstimate {
	/** Where a live bill is loaded from. */
	export interface Live {
		/**
		 * The bill frame's name. The page's route answers a request carrying it in
		 * `X-Remix-Target` with a {@link UsageEstimate.Bill} alone.
		 */
		frame: string;
		/** The address the bill first loads: the page's own, with the query the fields show. */
		src: string;
		/**
		 * Milliseconds of quiet after the last input before the bill is re-requested.
		 * @default 250
		 */
		delay?: number;
	}

	/** Value {@link UsageEstimate} provides to its form and sheet. */
	export interface Context {
		/** The live frame, when the bill re-prices while the reader types. */
		live?: Live;
	}

	/** Value {@link UsageEstimate.Total} provides to its cells. */
	export interface TotalContext {
		/** Marks the cells as the sum row's. */
		total: true;
	}

	/** Every native `<div>` attribute of the card, plus its live mode. */
	export interface Props extends TagProps<"div"> {
		/**
		 * Makes the sheet a frame that loads the bill and reloads it while the reader types;
		 * without it the sheet shows the bill written into it, and changes on submit.
		 */
		live?: Live;
	}

	/** Every native `<form>` attribute; it submits by GET to its `action`. */
	export interface FormProps extends Omit<TagProps<"form">, "method"> {
		/**
		 * Where the form submits, usually the page's own section anchor (`#pricing`), so the
		 * reloaded page opens on the new bill.
		 */
		action: string;
	}

	/** Every {@link Button} prop of the submit button. */
	export interface SubmitProps extends Omit<Button.Props, "type"> {}

	/** Every native `<div>` attribute of a block of the card or bill. */
	export interface BlockProps extends TagProps<"div"> {}

	/** Every native `<table>` attribute; `aria-label` names the bill, such as "Estimated monthly bill". */
	export interface TableProps extends TagProps<"table"> {}

	/** Every native `<tbody>` attribute of the bill's lines. */
	export interface LinesProps extends TagProps<"tbody"> {}

	/** Every native `<tr>` attribute of one line. */
	export interface LineProps extends TagProps<"tr"> {}

	/** Every native `<tr>` attribute of the sum row. */
	export interface TotalProps extends TagProps<"tr"> {}

	/** Every native `<th>` attribute of what a line charges for. */
	export interface LabelProps extends TagProps<"th"> {}

	/** Every native `<span>` attribute of the arithmetic under a label. */
	export interface DetailProps extends TagProps<"span"> {}

	/** Every native `<td>` attribute of a line's amount. */
	export interface AmountProps extends TagProps<"td"> {}

	/** Every native `<p>` attribute of the line under the total. */
	export interface FootnoteProps extends TagProps<"p"> {}

	/** Props accepted by {@link UsageEstimateLive}. */
	export interface LiveIslandProps {
		/** Name of the bill frame the island reloads, the calculator's `live.frame`. */
		frame: string;
		/** Milliseconds of quiet after the last input before the frame reloads. */
		delay: number;
	}
}

/**
 * A {@link UsageEstimate.Form} beside its {@link UsageEstimate.Sheet} on one card, side by
 * side from 40rem; with no script a submit reloads the page on the new bill. For `live`, map
 * {@link UsageEstimateLive} (`@sdxc/ui/landing/usage-estimate`) to re-price while typing.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the calculator's markup.
 * @example
 * <UsageEstimate>
 * 	<UsageEstimate.Form action="#pricing">
 * 		<TextField label="Hours a month" type="number" name="hours" defaultValue="40" />
 * 		<UsageEstimate.Submit>Estimate</UsageEstimate.Submit>
 * 	</UsageEstimate.Form>
 * 	<UsageEstimate.Sheet>{bill}</UsageEstimate.Sheet>
 * </UsageEstimate>
 * @example
 * <UsageEstimate live={{ frame: "pricing-bill", src: "/?hours=40" }}>
 * 	<UsageEstimate.Form action="#pricing">{fields}</UsageEstimate.Form>
 * 	<UsageEstimate.Sheet />
 * </UsageEstimate>
 */
export function UsageEstimate(handle: Handle<UsageEstimate.Props, UsageEstimate.Context>) {
	return () => {
		let { children, live, mix, ...rest } = handle.props;
		handle.context.set({ live });

		return (
			<div
				data-slot="usage-estimate"
				{...rest}
				mix={mergeMix([landingSurface(), container(CONTAINER_NAME)], mix)}
			>
				<div
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							borderRadius: "inherit",
						}),
						at(
							"40rem",
							CONTAINER_NAME,
							raw({ gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)" }),
						),
					]}
				>
					{children}
				</div>
			</div>
		);
	};
}

/**
 * The reader's numbers as a GET form: its controls, named as the page reads them from its
 * query, and a {@link UsageEstimate.Submit}, 1.25rem apart. In a live calculator it also
 * holds the island that re-prices the bill as the reader types.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 */
UsageEstimate.Form = function UsageEstimateForm(handle: Handle<UsageEstimate.FormProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let live = (handle.context.get(UsageEstimate) as UsageEstimate.Context | undefined)?.live;

		return (
			<form
				data-slot="usage-estimate-form"
				{...rest}
				method="get"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							alignItems: "stretch",
							gap: "1.25rem",
							padding: "1.5rem",
						}),
					],
					mix,
				)}
			>
				{children}
				{live === undefined ? null : (
					<UsageEstimateLive frame={live.frame} delay={live.delay ?? DEFAULT_DELAY} />
				)}
			</form>
		);
	};
};

/**
 * The form's submit button, a neutral surface button in the landing CTA chrome.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 */
UsageEstimate.Submit = function UsageEstimateSubmit(handle: Handle<UsageEstimate.SubmitProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Button
				color="neutral"
				variant="surface"
				{...rest}
				type="submit"
				mix={mergeMix([landingCtaChrome()], mix)}
			/>
		);
	};
};

/**
 * The tinted sheet the bill sits on, ruled from the form in `--ui-landing-hairline` and
 * rounded where it meets the card's corners. It shows the {@link UsageEstimate.Bill} written
 * into it, or in a live calculator the bill frame.
 *
 * @param handle Runtime handle carrying the sheet's props.
 * @returns The render function producing the sheet.
 */
UsageEstimate.Sheet = function UsageEstimateSheet(handle: Handle<UsageEstimate.BlockProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let live = (handle.context.get(UsageEstimate) as UsageEstimate.Context | undefined)?.live;

		return (
			<div
				data-slot="usage-estimate-sheet"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							padding: "1.5rem",
							backgroundColor: "color-mix(in oklch, CanvasText 3%, transparent)",
							borderEndEndRadius: "inherit",
							borderEndStartRadius: "inherit",
							boxShadow: "inset 0 1px 0 var(--ui-landing-hairline)",
						}),
						at(
							"40rem",
							CONTAINER_NAME,
							raw({
								borderStartEndRadius: "inherit",
								borderEndStartRadius: "0",
								boxShadow: "inset 1px 0 0 var(--ui-landing-hairline)",
							}),
						),
					],
					mix,
				)}
			>
				{live === undefined ? children : <Frame name={live.frame} src={live.src} />}
			</div>
		);
	};
};

/**
 * The bill a calculator shows: its {@link UsageEstimate.Table}, then a
 * {@link UsageEstimate.Footnote} and an {@link UsageEstimate.Action} at the sheet's foot. A
 * live route returns it alone for the frame.
 *
 * @param handle Runtime handle carrying the bill's props.
 * @returns The render function producing the bill.
 * @example
 * <UsageEstimate.Bill>
 * 	<UsageEstimate.Table aria-label="Estimated monthly bill">
 * 		<UsageEstimate.Lines>{lines}</UsageEstimate.Lines>
 * 		<UsageEstimate.Total><UsageEstimate.Label>Per month</UsageEstimate.Label><UsageEstimate.Amount>$0.00</UsageEstimate.Amount></UsageEstimate.Total>
 * 	</UsageEstimate.Table>
 * 	<UsageEstimate.Footnote>Readers are free.</UsageEstimate.Footnote>
 * </UsageEstimate.Bill>
 */
UsageEstimate.Bill = function UsageEstimateBill(handle: Handle<UsageEstimate.BlockProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="usage-estimate-bill"
				{...rest}
				mix={mergeMix(
					[raw({ display: "flex", flexDirection: "column", gap: "1rem", minBlockSize: "100%" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The bill's lines and total in a full-width column of tabular figures.
 *
 * @param handle Runtime handle carrying the table's props.
 * @returns The render function producing the table.
 */
UsageEstimate.Table = function UsageEstimateTable(handle: Handle<UsageEstimate.TableProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<table
				data-slot="usage-estimate-table"
				{...rest}
				mix={mergeMix(
					[
						raw({
							inlineSize: "100%",
							borderCollapse: "collapse",
							fontVariantNumeric: "tabular-nums",
							fontSize: "0.9375rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The bill's lines, in the order they add up.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the table body.
 */
UsageEstimate.Lines = function UsageEstimateLines(handle: Handle<UsageEstimate.LinesProps>) {
	return () => <tbody data-slot="usage-estimate-lines" {...handle.props} />;
};

/**
 * One line of the bill: a {@link UsageEstimate.Label} and its {@link UsageEstimate.Amount}.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
UsageEstimate.Line = function UsageEstimateLine(handle: Handle<UsageEstimate.LineProps>) {
	return () => <tr data-slot="usage-estimate-line" {...handle.props} />;
};

/**
 * The sum, set larger under a rule spanning the table. It is a polite live region, so a
 * re-priced bill is announced by its sum.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the table foot and its row.
 */
UsageEstimate.Total = function UsageEstimateTotal(
	handle: Handle<UsageEstimate.TotalProps, UsageEstimate.TotalContext>,
) {
	return () => {
		handle.context.set({ total: true });
		return (
			<tfoot aria-live="polite">
				<tr data-slot="usage-estimate-total" data-total="" {...handle.props} />
			</tfoot>
		);
	};
};

/**
 * What a line charges for, as the row's header cell, with an optional
 * {@link UsageEstimate.Detail} under it; emphasised in the total.
 *
 * @param handle Runtime handle carrying the cell's props.
 * @returns The render function producing the header cell.
 */
UsageEstimate.Label = function UsageEstimateLabel(handle: Handle<UsageEstimate.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let total = isTotal(handle);
		return (
			<th
				data-slot="usage-estimate-label"
				scope="row"
				{...rest}
				mix={mergeMix(
					[
						billCell(total),
						raw({
							textAlign: "start",
							fontWeight: total ? "600" : "400",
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
 * The arithmetic behind a line's amount, such as `35 h × $0.36`, in small mono under its label.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail.
 */
UsageEstimate.Detail = function UsageEstimateDetail(handle: Handle<UsageEstimate.DetailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="usage-estimate-detail"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							fontFamily: "var(--ui-font-mono)",
							fontSize: "0.75rem",
							fontWeight: "400",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The formatted amount, such as `$12.60`, pinned to the line's end; large in the total.
 *
 * @param handle Runtime handle carrying the cell's props.
 * @returns The render function producing the amount cell.
 */
UsageEstimate.Amount = function UsageEstimateAmount(handle: Handle<UsageEstimate.AmountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let total = isTotal(handle);
		return (
			<td
				data-slot="usage-estimate-amount"
				{...rest}
				mix={mergeMix(
					[
						billCell(total),
						raw({
							textAlign: "end",
							whiteSpace: "nowrap",
							paddingInlineStart: "1rem",
							fontSize: total ? "1.75rem" : "inherit",
							fontWeight: total ? "600" : "400",
							letterSpacing: total ? "-0.02em" : "normal",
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
 * A muted line under the total, such as what the price leaves out.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the footnote.
 */
UsageEstimate.Footnote = function UsageEstimateFootnote(
	handle: Handle<UsageEstimate.FootnoteProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="usage-estimate-footnote"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "0.875rem",
							color: "var(--ui-neutral-fg-muted)",
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The page's next step at the bill's foot, such as its primary CTA, stretched across the sheet.
 *
 * @param handle Runtime handle carrying the cell's props.
 * @returns The render function producing the action cell.
 */
UsageEstimate.Action = function UsageEstimateAction(handle: Handle<UsageEstimate.BlockProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="usage-estimate-action"
				{...rest}
				mix={mergeMix([raw({ display: "grid", marginBlockStart: "auto" })], mix)}
			/>
		);
	};
};

/** Whether a cell sits in the {@link UsageEstimate.Total} row. */
function isTotal(handle: Handle<unknown, any>): boolean {
	let context = handle.context.get(UsageEstimate.Total) as UsageEstimate.TotalContext | undefined;
	return context?.total === true;
}

/**
 * A bill cell's spacing on the shared baseline; the total's cells carry the rule, so it spans
 * the table's full width.
 */
function billCell(total: boolean) {
	return raw({
		paddingBlock: total ? "0.875rem 0" : "0.5rem",
		verticalAlign: "baseline",
		borderBlockStart: total ? "1px solid var(--ui-neutral-border-strong)" : "0",
	});
}

/**
 * The island a live calculator places in its form: it reloads the named bill frame for the
 * form's query as the reader types, and on submit, with the address following through
 * `replaceState`. Load `@sdxc/ui/landing/usage-estimate` in the browser entry.
 */
export const UsageEstimateLive: EntryComponent<UsageEstimate.LiveIslandProps> = clientEntry(
	"@sdxc/ui/landing/usage-estimate#UsageEstimateLive",
	function UsageEstimateLive(handle: Handle<UsageEstimate.LiveIslandProps>) {
		/** Reloads the bill frame from `src`; a frame missing from the page rejects. */
		let reload = async (src: string) => {
			let frame = handle.frames.get(handle.props.frame);
			if (frame === undefined) throw new Error(`No frame named ${handle.props.frame}`);
			await frame.reload({ src });
		};

		return () => (
			<span
				data-slot="usage-estimate-live"
				mix={[hidden(), usageEstimateLive({ reload, delay: handle.props.delay })]}
			/>
		);
	},
);
