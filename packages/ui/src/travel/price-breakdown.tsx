/**
 * A receipt block as composable parts: a `<dl>` of charges, each with its working beneath,
 * discounts in green with a minus, a bold total under a rule, and a note under the list.
 * Amounts arrive formatted and sit end-aligned in tabular figures; a named one is an `<output>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { border, fg } from "@sdxc/u/color";
import { raw, mergeMix } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, minIs, p } from "@sdxc/u/size";
import { leading, tabularNums, text, weight } from "@sdxc/u/typography";

/** The sign a discount's amount gains when the caller formatted it without one. */
const MINUS = "−";

/** Tone a line takes when `tone` is left out. */
const DEFAULT_TONE: PriceBreakdown.Tone = "default";

/**
 * Prop types for {@link PriceBreakdown} and its compound parts.
 */
export namespace PriceBreakdown {
	/** `"discount"` colours the line green and signs its amount with a minus. */
	export type Tone = "default" | "discount";

	/** Every native `<div>` attribute; holds the {@link PriceBreakdown.Lines} and a note. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<dl>` attribute; holds the lines and the total. */
	export interface LinesProps extends TagProps<"dl"> {}

	/** What every amount-bearing line takes; its children are what the charge is. */
	export interface AmountProps extends TagProps<"div"> {
		/** The amount, formatted by the caller, such as "$728.00". */
		amount: string;
		/**
		 * Wraps the amount in `<output name>`, so a script finds it by name
		 * (`form.elements.namedItem("nights-total")`) and updates it in place.
		 */
		name?: string;
		/** Written to `data-line`, a key a script can find the whole line by. */
		line?: string;
	}

	/** Props accepted by {@link PriceBreakdown.Line}. */
	export interface LineProps extends AmountProps {
		/** @default "default" */
		tone?: Tone;
	}

	/** Props accepted by {@link PriceBreakdown.Total}. */
	export interface TotalProps extends AmountProps {}

	/** Every native `<span>` attribute; how a charge was worked out. */
	export interface DetailProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute; small text under the receipt. */
	export interface NoteProps extends TagProps<"p"> {}
}

/**
 * Signs a discount's amount with a minus unless it already carries one.
 *
 * @param amount The amount as the caller formatted it.
 * @returns The amount led by exactly one minus sign.
 */
function asDiscount(amount: string): string {
	let trimmed = amount.trim();
	return /^[-−–]/.test(trimmed) ? trimmed : `${MINUS}${trimmed}`;
}

/** Props {@link AmountValue} reads. */
interface AmountValueProps {
	amount: string;
	name?: string;
}

/**
 * The amount itself, inside an `<output>` when it has a name. An output keeps the text it
 * is given and is reachable through its form's `elements`, which is how an island prices
 * a changed stay without re-rendering the receipt.
 *
 * @param handle Runtime handle carrying the amount and its name.
 * @returns The render function producing the amount's markup.
 */
function AmountValue(handle: Handle<AmountValueProps>) {
	return () => {
		let { amount, name } = handle.props;
		if (name === undefined) return <>{amount}</>;
		return <output name={name}>{amount}</output>;
	};
}

/**
 * Renders the receipt as a column of the parts it is given, usually a
 * {@link PriceBreakdown.Lines} list and a {@link PriceBreakdown.Note} under it.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the receipt's markup.
 * @example
 * <PriceBreakdown>
 * 	<PriceBreakdown.Lines>
 * 		<PriceBreakdown.Line amount="$728.00" name="nights">
 * 			4 nights<PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
 * 		</PriceBreakdown.Line>
 * 		<PriceBreakdown.Line amount="$72.80" tone="discount">Weekly stay discount</PriceBreakdown.Line>
 * 		<PriceBreakdown.Total amount="$745.20" name="total">Total</PriceBreakdown.Total>
 * 	</PriceBreakdown.Lines>
 * 	<PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
 * </PriceBreakdown>
 */
export function PriceBreakdown(handle: Handle<PriceBreakdown.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				data-slot="price-breakdown"
				{...rest}
				mix={mergeMix([minIs(0), vstack({ gap: 4 }), text("sm")], mix)}
			/>
		);
	};
}

/**
 * Renders the charges as a `<dl>`, so each line's label and amount stay paired in the
 * accessibility tree.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list's markup.
 * @example
 * <PriceBreakdown.Lines>
 * 	<PriceBreakdown.Line amount="$45.00">Cleaning fee</PriceBreakdown.Line>
 * </PriceBreakdown.Lines>
 */
PriceBreakdown.Lines = function PriceBreakdownLines(handle: Handle<PriceBreakdown.LinesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dl
				data-slot="price-breakdown-lines"
				{...rest}
				mix={mergeMix([m(0), vstack({ gap: 3 }), text("sm")], mix)}
			/>
		);
	};
};

/** Columns every line shares: the label takes what is left, the amount what it needs. */
const LINE_COLUMNS = raw({
	display: "grid",
	gridTemplateColumns: "minmax(0, 1fr) auto",
	columnGap: "1rem",
	alignItems: "baseline",
});

/**
 * Renders one charge: its children as the label, any {@link PriceBreakdown.Detail} under it in
 * muted small type, and its amount at the end. A discount is green and signed with a minus.
 *
 * @param handle Runtime handle carrying the line's props.
 * @returns The render function producing the line's markup.
 * @example
 * <PriceBreakdown.Line amount="$45.00">Cleaning fee</PriceBreakdown.Line>
 * @example
 * <PriceBreakdown.Line amount="$30.00" tone="discount" line="discount">Early-bird discount</PriceBreakdown.Line>
 */
PriceBreakdown.Line = function PriceBreakdownLine(handle: Handle<PriceBreakdown.LineProps>) {
	return () => {
		let { amount, name, line, tone = DEFAULT_TONE, children, mix, ...rest } = handle.props;
		let discount = tone === "discount";

		return (
			<div
				data-slot="price-breakdown-line"
				data-line={line}
				data-tone={discount ? "discount" : undefined}
				{...rest}
				mix={mergeMix([LINE_COLUMNS, discount ? fg("success") : fg("neutral.emphasis")], mix)}
			>
				<dt mix={[m(0), minIs(0), leading("1.4")]}>{children}</dt>
				<dd mix={[m(0), tabularNums(), raw({ textAlign: "end", whiteSpace: "nowrap" })]}>
					<AmountValue amount={discount ? asDiscount(amount) : amount} name={name} />
				</dd>
			</div>
		);
	};
};

/**
 * Renders how a charge was worked out, such as "$182 × 4 nights", on its own line under the
 * label in muted small type; write it inside a {@link PriceBreakdown.Line}.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the detail's markup.
 * @example
 * <PriceBreakdown.Detail>$182 × 4 nights</PriceBreakdown.Detail>
 */
PriceBreakdown.Detail = function PriceBreakdownDetail(handle: Handle<PriceBreakdown.DetailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="price-breakdown-detail"
				{...rest}
				mix={mergeMix(
					[raw({ display: "block" }), text("xs"), fg("neutral.muted"), tabularNums()],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the total: the same columns as a line, set bold and a step larger under a rule
 * that closes off the charges above it.
 *
 * @param handle Runtime handle carrying the total's props.
 * @returns The render function producing the total's markup.
 * @example
 * <PriceBreakdown.Total amount="$745.20" name="total">Total (USD)</PriceBreakdown.Total>
 */
PriceBreakdown.Total = function PriceBreakdownTotal(handle: Handle<PriceBreakdown.TotalProps>) {
	return () => {
		let { amount, name, line, children, mix, ...rest } = handle.props;

		return (
			<div
				data-slot="price-breakdown-total"
				data-line={line}
				{...rest}
				mix={mergeMix(
					[
						LINE_COLUMNS,
						border({ color: "neutral.border", width: 0 }),
						raw({ borderBlockStartWidth: "1px", borderBlockStartStyle: "solid" }),
						p(0),
						raw({ paddingBlockStart: "0.75rem" }),
						text("base"),
						weight("semibold"),
						fg("neutral.emphasis"),
					],
					mix,
				)}
			>
				<dt mix={[m(0), minIs(0)]}>{children}</dt>
				<dd mix={[m(0), tabularNums(), raw({ textAlign: "end", whiteSpace: "nowrap" })]}>
					<AmountValue amount={amount} name={name} />
				</dd>
			</div>
		);
	};
};

/**
 * Renders small muted text centred under the receipt, such as "You won't be charged yet";
 * write it after the {@link PriceBreakdown.Lines}, since a description list holds only
 * label and value groups.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the note's markup.
 * @example
 * <PriceBreakdown.Note>You won't be charged yet</PriceBreakdown.Note>
 */
PriceBreakdown.Note = function PriceBreakdownNote(handle: Handle<PriceBreakdown.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="price-breakdown-note"
				{...rest}
				mix={mergeMix([m(0), text("xs"), fg("neutral.muted"), raw({ textAlign: "center" })], mix)}
			/>
		);
	};
};
