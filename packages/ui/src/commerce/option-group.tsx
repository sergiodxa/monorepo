/**
 * Priced choices for something being ordered, as parts: a group is a fieldset of radios when
 * one pick is required, or of checkboxes up to a limit when the picks are extras, each with
 * what it adds to the price. Its island reprices the form live and holds each group to its limit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { mergeMix, raw } from "@sdxc/u/general";

/** The marker attribute the legend's layout selects its parts by. */
const PART = "data-option-group-part";

/** What a part reads when no group surrounds it: one checkbox pick. */
const DEFAULT_CONTEXT: OptionGroup.Context = { name: "option", required: false };

/** Prop types for {@link OptionGroup}, its parts and {@link OptionsLive}. */
export namespace OptionGroup {
	/** Props accepted by {@link OptionGroup}; the host is a `<fieldset>`. */
	export interface Props extends Omit<TagProps<"fieldset">, "name"> {
		/** The field every pick posts as. */
		name: string;
		/** Takes exactly one pick, drawn as radios; otherwise checkboxes. */
		required?: boolean;
		/** How many checkboxes may be ticked; ignored when `required`. @default 1 */
		max?: number;
	}

	/** What the group shares with its choices. */
	export interface Context {
		name: string;
		required: boolean;
	}

	/** Every native `<legend>` attribute. */
	export interface LegendProps extends TagProps<"legend"> {}

	/** Every native `<span>` attribute. */
	export interface TextProps extends TagProps<"span"> {}

	/** Props accepted by {@link OptionGroup.Choice}; the children are the pick's name. */
	export interface ChoiceProps extends TagProps<"label"> {
		/** The value the form posts. */
		value: string;
		/** What it adds, in the currency's minor units; `0` for a pick included in the price. */
		price: number;
		/** Ticks the pick at first. */
		checked?: boolean;
	}

	/** Props {@link OptionsLive} serializes for hydration. */
	export type LiveProps = {
		/** The id of the form whose total follows its picks. */
		form: string;
		/** The ISO 4217 code totals are written in, such as "USD". */
		currency: string;
		/** The locale totals are written in; the reader's own when unset. */
		locale?: string;
	};
}

/**
 * Renders a group: a `.Legend` holding its `.Title`, `.Hint` and `.Required` badge, then one
 * `.Choice` row per pick. Every input carries `data-price`, which {@link OptionsLive} sums,
 * and an optional group writes its limit to `data-max`.
 *
 * @example
 * <OptionGroup name="tortilla" required>
 * 	<OptionGroup.Legend>
 * 		<OptionGroup.Title>Tortilla</OptionGroup.Title>
 * 		<OptionGroup.Hint>Pick one</OptionGroup.Hint>
 * 		<OptionGroup.Required>Required</OptionGroup.Required>
 * 	</OptionGroup.Legend>
 * 	<OptionGroup.Choice value="corn" price={0} checked>Blue corn</OptionGroup.Choice>
 * 	<OptionGroup.Choice value="flour" price={50}>Flour<OptionGroup.Cost>+$0.50</OptionGroup.Cost></OptionGroup.Choice>
 * </OptionGroup>
 */
export function OptionGroup(handle: Handle<OptionGroup.Props, OptionGroup.Context>) {
	return () => {
		let { max = 1, mix, name, required = false, ...rest } = handle.props;
		handle.context.set({ name, required });
		return (
			<fieldset
				data-slot="option-group"
				{...rest}
				data-max={required ? undefined : String(max)}
				mix={mergeMix(
					[raw({ display: "grid", gap: "0.25rem", margin: "0", padding: "0", border: "0" })],
					mix,
				)}
			/>
		);
	};
}

/**
 * The group's legend, first in the group: the `.Title` and `.Hint` stacked at the start and a
 * `.Required` badge centred at the end.
 */
OptionGroup.Legend = function OptionGroupLegend(handle: Handle<OptionGroup.LegendProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<legend
				data-slot="option-group-legend"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							alignItems: "center",
							columnGap: "0.75rem",
							rowGap: "0.0625rem",
							inlineSize: "100%",
							padding: "0",
							marginBlockEnd: "0.375rem",
							[`& > [${PART}=text]`]: { gridColumn: "1" },
							[`& > [${PART}=badge]`]: { gridColumn: "2", gridRow: "1 / span 2" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The group's name, such as "Tortilla". */
OptionGroup.Title = function OptionGroupTitle(handle: Handle<OptionGroup.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="option-group-title"
				{...rest}
				data-option-group-part="text"
				mix={mergeMix(
					[raw({ fontSize: "1rem", fontWeight: "750", color: "var(--ui-neutral-fg-emphasis)" })],
					mix,
				)}
			/>
		);
	};
};

/** A muted line under the title, such as "Pick one" or "Optional, up to 3". */
OptionGroup.Hint = function OptionGroupHint(handle: Handle<OptionGroup.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="option-group-hint"
				{...rest}
				data-option-group-part="text"
				mix={mergeMix([raw({ fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })], mix)}
			/>
		);
	};
};

/** The badge a required group carries, such as "Required". */
OptionGroup.Required = function OptionGroupRequired(handle: Handle<OptionGroup.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="option-group-required"
				{...rest}
				data-option-group-part="badge"
				mix={mergeMix(
					[
						raw({
							flexShrink: "0",
							paddingInline: "0.5rem",
							paddingBlock: "0.125rem",
							borderRadius: "999px",
							fontSize: "0.75rem",
							fontWeight: "700",
							color: "var(--ui-neutral-fg-on-solid)",
							backgroundColor: "var(--ui-neutral-bg-solid)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One pick as a row: a radio in a required group, a checkbox otherwise, then its name and
 * any `.Cost` pushed to the end. Every radio of a required group is `required`, so the
 * browser asks for a pick before the form posts.
 *
 * @example <OptionGroup.Choice value="guac" price={150}>Guacamole<OptionGroup.Cost>+$1.50</OptionGroup.Cost></OptionGroup.Choice>
 */
OptionGroup.Choice = function OptionGroupChoice(handle: Handle<OptionGroup.ChoiceProps>) {
	return () => {
		let { checked, children, mix, price, value, ...rest } = handle.props;
		let group =
			(handle.context.get(OptionGroup) as OptionGroup.Context | undefined) ?? DEFAULT_CONTEXT;
		return (
			<label
				data-slot="option-group-choice"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "1.25rem minmax(0, 1fr)",
							alignItems: "center",
							gap: "0.75rem",
							minBlockSize: "2.75rem",
							paddingInline: "0.25rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							cursor: "pointer",
							"&:has(input:disabled)": { opacity: "0.5", cursor: "not-allowed" },
							"& input": {
								inlineSize: "1.125rem",
								blockSize: "1.125rem",
								margin: "0",
								accentColor: "var(--ui-color-brand-600)",
							},
						}),
					],
					mix,
				)}
			>
				<input
					type={group.required ? "radio" : "checkbox"}
					name={group.name}
					value={value}
					data-price={String(price)}
					checked={checked ? true : undefined}
					required={group.required ? true : undefined}
				/>
				<span
					mix={[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.75rem",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					]}
				>
					{children}
				</span>
			</label>
		);
	};
};

/** What a pick adds to the price as the reader sees it, such as "+$0.50", at the row's end. */
OptionGroup.Cost = function OptionGroupCost(handle: Handle<OptionGroup.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="option-group-cost"
				{...rest}
				mix={mergeMix(
					[
						raw({
							marginInlineStart: "auto",
							fontSize: "0.875rem",
							fontVariantNumeric: "tabular-nums",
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
 * Writes an amount in minor units in a currency, with the currency's own number of decimals.
 *
 * @example formatMinor(1150, "USD", "en-US") // "$11.50"
 */
function formatMinor(minor: number, currency: string, locale: string | undefined): string {
	let format = new Intl.NumberFormat(locale, { style: "currency", currency });
	let digits = format.resolvedOptions().maximumFractionDigits ?? 2;
	return format.format(minor / 10 ** digits);
}

/** Prices one form as it stands and holds each optional group to its limit. */
function reprice(form: HTMLFormElement, props: OptionGroup.LiveProps) {
	let base = Number(form.dataset.base ?? "0");
	let picks = [...form.querySelectorAll<HTMLInputElement>("input[data-price]:checked")].reduce(
		(sum, input) => sum + Number(input.dataset.price ?? "0"),
		0,
	);
	let field = form.querySelector<HTMLInputElement>("input[data-options-qty-field]");
	let max = Number(field?.max || "99");
	let qty = field === null ? 1 : Math.min(Math.max(Number(field.value) || 1, 1), max);
	for (let total of form.querySelectorAll<HTMLElement>("[data-options-total]")) {
		total.textContent = formatMinor((base + picks) * qty, props.currency, props.locale);
	}
	for (let count of form.querySelectorAll<HTMLElement>("[data-options-qty]")) {
		count.textContent = String(qty);
	}
	for (let group of form.querySelectorAll<HTMLFieldSetElement>("fieldset[data-max]")) {
		let limit = Number(group.dataset.max ?? "0");
		let boxes = [...group.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
		let full = boxes.filter((box) => box.checked).length >= limit;
		for (let box of boxes) box.disabled = full && !box.checked;
	}
}

/**
 * The island behind an options form. Each change reprices `[data-options-total]`: the
 * form's `data-base` plus every ticked `data-price`, times its `data-options-qty-field`. It
 * also stops an optional group at its limit and closes an enclosing dialog as the form posts.
 */
export const OptionsLive: EntryComponent<OptionGroup.LiveProps> = clientEntry(
	"@sdxc/ui/commerce/option-group#OptionsLive",
	function OptionsLive(handle: Handle<OptionGroup.LiveProps>) {
		handle.queueTask(() => {
			let form = document.getElementById(handle.props.form);
			if (!(form instanceof HTMLFormElement) || handle.signal.aborted) return;
			let target = form;
			let update = () => reprice(target, handle.props);
			target.addEventListener("input", update, { signal: handle.signal });
			target.addEventListener("change", update, { signal: handle.signal });
			target.addEventListener(
				"submit",
				() => {
					let dialog = target.closest("dialog");
					if (dialog !== null) queueMicrotask(() => dialog.close());
				},
				{ signal: handle.signal },
			);
			update();
		});
		return () => <span hidden data-slot="options-live" />;
	},
);
