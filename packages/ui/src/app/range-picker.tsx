/**
 * The time range for a dashboard, kept in the URL, built from preset and custom-range parts:
 * preset ranges as a segmented control of
 * GET-form buttons with letter-key hints, a Custom entry that opens a date range in a
 * popover, and a native select in its place when the container is narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { CalendarIcon } from "@sdxc/icons";
import { bg, border } from "@sdxc/u/color";
import { opacity, rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { container, hstack, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs, minIs, mis, p, pi } from "@sdxc/u/size";
import { focusVisible } from "@sdxc/u/state";
import { nowrap, tabularNums, text } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { DateField } from "../components/date-field.js";
import { DateRangePicker } from "../components/date-range-picker.js";
import { Keyboard } from "../components/keyboard.js";
import { Popover } from "../components/popover.js";
import { segmentedItem, segmentedTrack } from "../styles/segmented-control.js";

/** Container the picker measures; below {@link WIDE_WIDTH} of its own width it becomes a select. */
const PICKER_CONTAINER = "ui-range-picker";

/** The picker's width in a row with room to spare, and the narrowest that still shows segments. */
const WIDE_WIDTH = "24rem";

/** Query parameter the picker writes when `name` is omitted. */
const DEFAULT_NAME = "range";

/** Value the custom range submits under `name`, beside its start and end dates. */
export const RANGE_PICKER_CUSTOM_VALUE = "custom";

/** Attribute naming the letter key that picks a preset, read by `rangePickerKeys()`. */
export const RANGE_PICKER_KEY_ATTRIBUTE = "data-range-key";

/** Attribute `rangePickerKeys()` sets on the picker once it submits the select on change. */
export const RANGE_PICKER_ENHANCED_ATTRIBUTE = "data-range-picker-enhanced";

/** Where a part is being drawn: the segmented track, the narrow select, or the popover and its trigger. */
type Place = "segment" | "option" | "select-extra" | "popover";

/**
 * Prop types for {@link RangePicker} and its parts.
 */
export namespace RangePicker {
	/** Every native `<div>` attribute, plus the range in effect and where it submits. */
	export interface Props extends TagProps<"div"> {
		/** The range in effect: a preset's `value`, or {@link RANGE_PICKER_CUSTOM_VALUE}. */
		value?: string;
		/** @default {@link DEFAULT_NAME} */
		name?: string;
		/** Where the forms submit; the current URL when omitted. */
		action?: string;
		/** Other query parameters to keep, submitted as hidden fields (filters, the open tab). */
		params?: Readonly<Record<string, string>>;
		/** Accessible name of the preset group and the select ("Time range"). */
		"aria-label": string;
		/** Submits the select without script and the custom range ("Apply"). */
		applyLabel: string;
		/**
		 * Shows each preset's key as a hint inside its segment.
		 *
		 * @default true
		 */
		keyHints?: boolean;
	}

	/** What the picker resolves once and shares with its parts. */
	export interface Context {
		value?: string;
		name: string;
		action?: string;
		params?: Readonly<Record<string, string>>;
		popoverId: string;
		applyLabel: string;
		keyHints: boolean;
	}

	/** One preset range, its segment's short text as children ("7d"). */
	export interface PresetProps {
		/** What the picker submits under `name` ("7d"). */
		value: string;
		/** The full name, for the select option and the segment's accessible name ("Last 7 days"). */
		description?: string;
		/** A single letter that picks the preset once `rangePickerKeys()` is attached ("w"). */
		shortcut?: string;
		children?: RemixNode;
	}

	/** The custom range's fields, its entry's text ("Custom") as children. */
	export interface CustomProps {
		/** Query parameter of the range's first day. */
		startName: string;
		/** Query parameter of the range's last day. */
		endName: string;
		/** First day of the range in effect, `YYYY-MM-DD`. */
		start?: string;
		/** Last day of the range in effect, `YYYY-MM-DD`. */
		end?: string;
		/** Earliest selectable day, `YYYY-MM-DD`. */
		min?: string;
		/** Latest selectable day, `YYYY-MM-DD`. */
		max?: string;
		/** The first-day field's label ("From"). */
		startLabel?: string;
		/** The last-day field's label ("To"). */
		endLabel?: string;
		/** Letter that opens the custom range once `rangePickerKeys()` is attached. */
		shortcut?: string;
		/** The entry's text, also the narrow calendar button's accessible name; a plain string. */
		children: string;
	}
}

namespace HiddenParams {
	export interface Props {
		params?: Readonly<Record<string, string>>;
	}
}

/** The query parameters every form of the picker carries through, so a range change keeps the rest. */
function HiddenParams(handle: Handle<HiddenParams.Props>) {
	return () =>
		Object.entries(handle.props.params ?? {}).map(([key, value]) => (
			<input key={key} type="hidden" name={key} value={value} />
		));
}

namespace PlaceScope {
	export interface Props {
		place: Place;
		children?: RemixNode;
	}
	export interface Context {
		place: Place;
	}
}

/**
 * Draws the picker's parts for one place: the same children render once per place, and each
 * part draws only what belongs there.
 */
function PlaceScope(handle: Handle<PlaceScope.Props, PlaceScope.Context>) {
	return () => {
		handle.context.set({ place: handle.props.place });
		return <>{handle.props.children}</>;
	};
}

/**
 * The picker's context and the place a part is drawn in, or the defaults a part uses alone.
 *
 * @param picker What `handle.context.get(RangePicker)` returned.
 * @param scope What `handle.context.get(PlaceScope)` returned.
 * @returns The resolved context and place.
 */
function partContext(picker: unknown, scope: unknown): RangePicker.Context & { place: Place } {
	let context = (picker as RangePicker.Context | undefined) ?? {
		name: DEFAULT_NAME,
		popoverId: "range-picker-custom",
		applyLabel: "Apply",
		keyHints: true,
	};
	return { ...context, place: (scope as PlaceScope.Context | undefined)?.place ?? "segment" };
}

/** The look of a segment, preset and Custom entry alike. */
function segmentStyle() {
	return [
		inlineFlex(),
		items("center"),
		bs("100%"),
		pi(2.5),
		text("sm"),
		nowrap(),
		tabularNums(),
		cursor("default"),
		raw({ gap: "0.375rem" }),
		segmentedItem(),
	];
}

namespace KeyHint {
	export interface Props {
		shortcut?: string;
	}
}

/** A segment's key cap, when the picker shows hints and the segment has a key. */
function KeyHint(handle: Handle<KeyHint.Props>) {
	return () => {
		let { shortcut } = handle.props;
		let context = handle.context.get(RangePicker) as RangePicker.Context | undefined;
		if (!shortcut || context?.keyHints === false) return null;
		return (
			<Keyboard aria-hidden="true" mix={[mis(0), bs("1.125rem"), minIs("1.125rem"), opacity(80)]}>
				{shortcut.toUpperCase()}
			</Keyboard>
		);
	};
}

/**
 * Renders the picker from its {@link RangePicker.Preset}s and {@link RangePicker.Custom}. Each
 * preset is a submit button of a GET form, pressed when it is the range in effect; under a 24rem
 * container the segments give way to a select with an Apply button. Attach `rangePickerKeys()`
 * for letter keys and to submit the select on change.
 *
 * @param handle Runtime handle carrying the picker's props.
 * @returns The render function producing the picker's markup.
 * @example
 * <RangePicker value={range} params={{ monitor: monitorId }} aria-label="Time range" applyLabel="Apply" mix={rangePickerKeys()}>
 * 	<RangePicker.Preset value="24h" description="Last 24 hours" shortcut="d">24h</RangePicker.Preset>
 * 	<RangePicker.Preset value="7d" description="Last 7 days" shortcut="w">7d</RangePicker.Preset>
 * 	<RangePicker.Custom startName="from" endName="to" start={from} end={to} shortcut="c">Custom</RangePicker.Custom>
 * </RangePicker>
 */
export function RangePicker(handle: Handle<RangePicker.Props, RangePicker.Context>) {
	return () => {
		let { value, name, action, params, applyLabel, keyHints, children, mix, ...rest } =
			handle.props;
		let label = rest["aria-label"];
		handle.context.set({
			value,
			name: name ?? DEFAULT_NAME,
			action,
			params,
			popoverId: `${rest.id ?? handle.id}-custom`,
			applyLabel,
			keyHints: keyHints ?? true,
		});

		return (
			<div
				data-slot="range-picker"
				{...rest}
				aria-label={undefined}
				mix={mergeMix(
					[
						/**
						 * As a size container the picker has no content width of its own, so it
						 * claims the wide layout's breakpoint as its intrinsic width: an auto-width
						 * flex item gets room for the segments and shrinks into the select.
						 */
						raw({
							display: "flex",
							justifyContent: "flex-end",
							flex: "0 1 auto",
							containIntrinsicInlineSize: WIDE_WIDTH,
						}),
						maxIs("100%"),
						minIs(0),
						container(PICKER_CONTAINER),
					],
					mix,
				)}
			>
				<form
					method="get"
					action={action}
					data-slot="range-picker-segments"
					mix={[
						/**
						 * Both displays live in one rule, so the wide layout always wins at its width
						 * whatever order the stylesheet layers land in.
						 */
						raw({
							display: "none",
							[`@container ${PICKER_CONTAINER} (min-width: ${WIDE_WIDTH})`]: { display: "flex" },
						}),
					]}
				>
					<HiddenParams params={params} />
					<div role="group" aria-label={label} mix={[segmentedTrack(), bs("2rem")]}>
						<PlaceScope place="segment">{children}</PlaceScope>
					</div>
				</form>
				<form
					method="get"
					action={action}
					data-slot="range-picker-select"
					mix={[
						hstack({ gap: 2, align: "center" }),
						is("full"),
						minIs(0),
						raw({
							[`@container ${PICKER_CONTAINER} (min-width: ${WIDE_WIDTH})`]: { display: "none" },
						}),
					]}
				>
					<HiddenParams params={params} />
					<select
						name={name ?? DEFAULT_NAME}
						aria-label={label}
						mix={[
							raw({ flex: "1 1 auto" }),
							minIs(0),
							bs("2rem"),
							pi(2),
							rounded("md"),
							bg(),
							border({ color: "neutral", width: 1, style: "solid" }),
							text("sm"),
							focusVisible(
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "1px" }),
							),
						]}
					>
						<PlaceScope place="option">{children}</PlaceScope>
					</select>
					<span
						data-slot="range-picker-apply"
						mix={[
							raw({
								display: "contents",
								[`:where([${RANGE_PICKER_ENHANCED_ATTRIBUTE}]) &`]: { display: "none" },
							}),
						]}
					>
						<Button type="submit" size="sm" variant="outline" color="neutral">
							{applyLabel}
						</Button>
					</span>
					<PlaceScope place="select-extra">{children}</PlaceScope>
				</form>
				<PlaceScope place="popover">{children}</PlaceScope>
			</div>
		);
	};
}

/**
 * One preset range: a pressed-when-current submit button in the segmented track, and an
 * `<option>` named by its `description` in the narrow select.
 *
 * @param handle Runtime handle carrying the preset.
 * @returns The render function producing the preset for the place it is drawn in.
 * @example <RangePicker.Preset value="7d" description="Last 7 days" shortcut="w">7d</RangePicker.Preset>
 */
RangePicker.Preset = function RangePickerPreset(handle: Handle<RangePicker.PresetProps>) {
	return () => {
		let { value, description, shortcut, children } = handle.props;
		let context = partContext(handle.context.get(RangePicker), handle.context.get(PlaceScope));
		if (context.place === "segment") {
			return (
				<button
					type="submit"
					name={context.name}
					value={value}
					aria-label={description}
					aria-pressed={value === context.value ? "true" : "false"}
					aria-keyshortcuts={shortcut?.toUpperCase()}
					data-range-key={shortcut?.toLowerCase()}
					data-slot="range-picker-preset"
					mix={segmentStyle()}
				>
					{children}
					<KeyHint shortcut={shortcut} />
				</button>
			);
		}
		if (context.place === "option") {
			return (
				<option
					value={value}
					selected={value === context.value}
					data-range-key={shortcut?.toLowerCase()}
				>
					{description ?? children}
				</option>
			);
		}
		return null;
	};
};

/**
 * The custom range: a Custom segment and, under 24rem, a calendar button, both opening a
 * popover with a date range and Apply; while it is the range in effect the select names it.
 *
 * @param handle Runtime handle carrying the custom range's fields.
 * @returns The render function producing the custom range for the place it is drawn in.
 * @example <RangePicker.Custom startName="from" endName="to" startLabel="From" endLabel="To">Custom</RangePicker.Custom>
 */
RangePicker.Custom = function RangePickerCustom(handle: Handle<RangePicker.CustomProps>) {
	return () => {
		let { startName, endName, start, end, min, max, startLabel, endLabel, shortcut, children } =
			handle.props;
		let context = partContext(handle.context.get(RangePicker), handle.context.get(PlaceScope));
		let isCustom = context.value === RANGE_PICKER_CUSTOM_VALUE;
		if (context.place === "segment") {
			return (
				<button
					type="button"
					commandfor={context.popoverId}
					command="toggle-popover"
					aria-pressed={isCustom ? "true" : "false"}
					aria-keyshortcuts={shortcut?.toUpperCase()}
					data-range-key={shortcut?.toLowerCase()}
					data-slot="range-picker-custom"
					mix={segmentStyle()}
				>
					<CalendarIcon size={14} aria-hidden="true" />
					{children}
					<KeyHint shortcut={shortcut} />
				</button>
			);
		}
		if (context.place === "option") {
			return isCustom ? (
				<option value={RANGE_PICKER_CUSTOM_VALUE} selected>
					{children}
				</option>
			) : null;
		}
		if (context.place === "select-extra") {
			return (
				<Button
					type="button"
					size="sm"
					variant="outline"
					color="neutral"
					commandfor={context.popoverId}
					command="toggle-popover"
					aria-label={children}
					data-range-key={shortcut?.toLowerCase()}
					mix={[raw({ "--ui-button-icon-radius": "var(--ui-radius-md, 0.375rem)" })]}
				>
					<CalendarIcon size={14} aria-hidden="true" />
				</Button>
			);
		}
		return (
			<Popover id={context.popoverId} placement="bottom-end">
				<form
					method="get"
					action={context.action}
					mix={[vstack({ gap: 3, align: "stretch" }), p(3)]}
				>
					<HiddenParams params={context.params} />
					<input type="hidden" name={context.name} value={RANGE_PICKER_CUSTOM_VALUE} />
					<DateRangePicker layout="split">
						<DateField name={startName} defaultValue={start} min={min} max={max} required>
							{startLabel ? <DateField.Label>{startLabel}</DateField.Label> : null}
						</DateField>
						<DateField name={endName} defaultValue={end} min={min} max={max} required>
							{endLabel ? <DateField.Label>{endLabel}</DateField.Label> : null}
						</DateField>
					</DateRangePicker>
					<Button type="submit" size="sm" mix={[raw({ alignSelf: "flex-end" })]}>
						{context.applyLabel}
					</Button>
				</form>
			</Popover>
		);
	};
};
