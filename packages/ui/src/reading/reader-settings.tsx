/**
 * A reader's settings as one plain form, built from parts: each choice a fieldset of radio
 * buttons drawn as specimens (a size as "Aa" at that size, a paper as a swatch of it), then
 * the form's actions. It posts like any form, so the page keeps the choice however it likes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";

/**
 * Prop types for {@link ReaderSettings} and its compound parts.
 */
export namespace ReaderSettings {
	/** What a choice shares with its options. */
	export interface ChoiceContext {
		name: string;
		value?: string;
	}

	/**
	 * The custom properties the settings read, set on the root through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** A legend's colour. */
		"--ui-reader-settings-legend-fg"?: string;
		/** The `font-variant-caps` legends are set in; `all-small-caps` by default. */
		"--ui-reader-settings-legend-caps"?: string;
		/** An option's border colour. */
		"--ui-reader-settings-option-border"?: string;
		/** The chosen option's border and inner ring colour. */
		"--ui-reader-settings-option-checked"?: string;
		/** An option's corner radius; 4px by default. */
		"--ui-reader-settings-option-radius"?: string;
		/** An option's smallest width; 3rem by default. */
		"--ui-reader-settings-option-min-width"?: string;
	}

	/** Every native `<form>` attribute; it posts by default, to `action`. */
	export interface Props extends TagProps<"form"> {}

	/** Every native `<fieldset>` attribute, plus the radio group's name and current value. */
	export interface ChoiceProps extends TagProps<"fieldset"> {
		/** The field name every option in the choice submits under. */
		name: string;
		/** The value the reader has now, whose option starts checked. */
		value?: string;
	}

	/** Every native `<legend>` attribute. */
	export interface LegendProps extends TagProps<"legend"> {}

	/**
	 * Every native `<label>` attribute, plus the value the option submits. Set its sample look,
	 * such as a paper's colours or a face, with `style` or `mix`.
	 */
	export interface OptionProps extends TagProps<"label"> {
		value: string;
		/** Disables the option's radio button. */
		disabled?: boolean;
	}

	/** Every native `<span>` attribute. */
	export interface SampleProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute. */
	export interface ActionsProps extends TagProps<"div"> {}
}

/**
 * Renders the settings as a `method="post"` form stacking its parts in the order written;
 * a `method` or `action` passed replaces the default.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 * @example
 * <ReaderSettings action="/settings">
 * 	<ReaderSettings.Choice name="paper" value="sepia">
 * 		<ReaderSettings.Legend>Paper</ReaderSettings.Legend>
 * 		<ReaderSettings.Option value="light">White</ReaderSettings.Option>
 * 		<ReaderSettings.Option value="sepia" style={{ backgroundColor: "#f1e7d0" }}>Sepia</ReaderSettings.Option>
 * 	</ReaderSettings.Choice>
 * 	<ReaderSettings.Actions><Button type="submit">Set the page</Button></ReaderSettings.Actions>
 * </ReaderSettings>
 */
export function ReaderSettings(handle: Handle<ReaderSettings.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<form
				method="post"
				data-slot="reader-settings"
				{...rest}
				mix={mergeMix([vstack({ gap: 5, align: "stretch" })], mix)}
			/>
		);
	};
}

/**
 * One setting as a fieldset whose options wrap in a row under its legend, sharing `name` and
 * the current `value` with every {@link ReaderSettings.Option}.
 *
 * @param handle Runtime handle carrying the fieldset's props.
 * @returns The render function producing the choice.
 * @example
 * <ReaderSettings.Choice name="size" value="m">
 * 	<ReaderSettings.Legend>Size</ReaderSettings.Legend>
 * 	…
 * </ReaderSettings.Choice>
 */
ReaderSettings.Choice = function ReaderSettingsChoice(
	handle: Handle<ReaderSettings.ChoiceProps, ReaderSettings.ChoiceContext>,
) {
	return () => {
		let { mix, name, value, ...rest } = handle.props;
		handle.context.set({ name, value });
		return (
			<fieldset
				data-slot="reader-settings-choice"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "stretch",
							gap: "0.5rem",
							border: "0",
							margin: "0",
							padding: "0",
							minInlineSize: "0",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The choice's name in small capitals, above its options.
 *
 * @param handle Runtime handle carrying the legend's props.
 * @returns The render function producing the legend.
 * @example <ReaderSettings.Legend>Line length</ReaderSettings.Legend>
 */
ReaderSettings.Legend = function ReaderSettingsLegend(handle: Handle<ReaderSettings.LegendProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<legend
				data-slot="reader-settings-legend"
				{...rest}
				mix={mergeMix(
					[
						raw({
							padding: "0",
							marginBlockEnd: "0.5rem",
							fontVariantCaps: "var(--ui-reader-settings-legend-caps, all-small-caps)",
							letterSpacing: "0.06em",
							color: "var(--ui-reader-settings-legend-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One option: a chip holding a radio button and the option's specimen, ringed when chosen and
 * when its button has keyboard focus. Its children name it; for a specimen that is only a
 * glyph, put the glyph in a {@link ReaderSettings.Sample} beside the name, hidden from view.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the option.
 * @example <ReaderSettings.Option value="dark" style={{ backgroundColor: "#222", color: "#eee" }}>Night</ReaderSettings.Option>
 */
ReaderSettings.Option = function ReaderSettingsOption(handle: Handle<ReaderSettings.OptionProps>) {
	return () => {
		let { children, disabled, mix, value, ...rest } = handle.props;
		let choice = handle.context.get(ReaderSettings.Choice) as
			| ReaderSettings.ChoiceContext
			| undefined;
		return (
			<label
				data-slot="reader-settings-option"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center", justify: "center" }),
						raw({
							position: "relative",
							minInlineSize: "var(--ui-reader-settings-option-min-width, 3rem)",
							minBlockSize: "2.75rem",
							paddingInline: "0.875rem",
							border: "1px solid var(--ui-reader-settings-option-border, var(--ui-neutral-border))",
							borderRadius: "var(--ui-reader-settings-option-radius, 4px)",
							cursor: "pointer",
							"&:hover": { borderColor: "var(--ui-neutral-border-strong)" },
							"&:has(:checked)": {
								borderColor: "var(--ui-reader-settings-option-checked, var(--ui-brand-fg))",
								boxShadow:
									"inset 0 0 0 1px var(--ui-reader-settings-option-checked, var(--ui-brand-fg))",
							},
							"&:has(:focus-visible)": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
							},
							"&:has(:disabled)": { cursor: "not-allowed", opacity: "0.5" },
						}),
					],
					mix,
				)}
			>
				<input
					type="radio"
					name={choice?.name}
					value={value}
					checked={choice?.value === value}
					disabled={disabled}
					mix={[
						raw({
							position: "absolute",
							opacity: "0",
							inlineSize: "1px",
							blockSize: "1px",
							margin: "0",
							pointerEvents: "none",
						}),
					]}
				/>
				{children}
			</label>
		);
	};
};

/**
 * A specimen drawn inside an option, such as "Aa" at the option's size, hidden from assistive
 * tech so the option's name reads alone.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the sample.
 * @example <ReaderSettings.Sample style={{ fontSize: "1.25rem" }}>Aa</ReaderSettings.Sample>
 */
ReaderSettings.Sample = function ReaderSettingsSample(handle: Handle<ReaderSettings.SampleProps>) {
	return () => <span aria-hidden="true" data-slot="reader-settings-sample" {...handle.props} />;
};

/**
 * The form's last row, wrapping its submit button and a status line side by side.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the actions.
 * @example
 * <ReaderSettings.Actions>
 * 	<Button type="submit">Set the page</Button>
 * 	<p role="status">Saved.</p>
 * </ReaderSettings.Actions>
 */
ReaderSettings.Actions = function ReaderSettingsActions(
	handle: Handle<ReaderSettings.ActionsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="reader-settings-actions"
				{...rest}
				mix={mergeMix([hstack({ gap: 4, align: "center" }), raw({ flexWrap: "wrap" })], mix)}
			/>
		);
	};
};
