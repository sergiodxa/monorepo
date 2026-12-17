/**
 * The "Display" form beside a list, as pieces a caller arranges: layout, grouping, ordering,
 * density and the visible properties, each a field of one GET form, so the URL holds the view
 * and a link shares it. Put it in a popover behind a trigger, or inline in another menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { SlidersHorizontalIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, inlineFlex, items, justify, shrink, vstack } from "@sdxc/u/layout";
import { bs, is, m, maxIs, minIs, p, pi } from "@sdxc/u/size";
import { has, hover, when } from "@sdxc/u/state";
import { nowrap, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Popover } from "../components/popover.js";
import { Select } from "../components/select.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { segmentedItem, segmentedTrack } from "../styles/segmented-control.js";

import { carriedParams, paramValues } from "./utils/search-params.js";

/** The URL read when `url` is unset: a page with nothing applied. */
const DEFAULT_URL = "/";

/** The marker attribute the form's and fields' layouts select their parts by. */
const PART = "data-view-options-part";

/** Prop types for {@link ViewOptions} and its parts. */
export namespace ViewOptions {
	/** Every native `<form>` attribute, plus where the view is read from and applied. */
	export interface Props extends Omit<TagProps<"form">, "id" | "method"> {
		/** Prefix for the popover and field ids; unique on the page. */
		id: string;
		/**
		 * The page's current URL, where every applied value is read from.
		 *
		 * @default "/", a page with no parameters
		 */
		url?: URL | string;
		/** Where Apply submits. Defaults to the current path. */
		action?: string;
		/** The named `<Frame>` Apply loads into, so only that frame reloads; unset loads the page. */
		target?: string;
	}

	/**
	 * What the form shares with its parts: the URL fields read from, and the parameters its
	 * fields write, which the form leaves out of the parameters it carries through.
	 */
	export interface Context {
		id: string;
		url: URL | string;
		/** Filled by each field as it renders, then read by the carried parameters after them. */
		owned: Set<string>;
	}

	/** What a field row shares with its label and control. */
	export interface FieldContext {
		/** The visible label's id, which names a segmented or chip control. */
		labelId: string;
		/** The control's id, which the label points at. */
		controlId: string;
	}

	/** A single-choice control's parameter and the choice the list uses while the URL names none. */
	export interface ChoiceProps {
		/** The search parameter it writes. */
		name: string;
		/** The choice the list uses while the URL names none. */
		defaultValue: string;
	}

	/** Every native `<fieldset>` attribute, plus the parameter it writes. */
	export interface SegmentedProps extends ChoiceProps, Omit<TagProps<"fieldset">, "name"> {}

	/** Every `Select` attribute, plus the parameter it writes. */
	export interface SelectProps extends ChoiceProps, Omit<Select.Props, "name" | "defaultValue"> {}

	/** Every native `<fieldset>` attribute, plus the repeated parameter it writes. */
	export interface ChipsProps extends Omit<TagProps<"fieldset">, "name"> {
		/** The search parameter it writes, once per chip that is on. */
		name: string;
		/** The properties shown while the URL names none. */
		defaultValue: readonly string[];
	}

	/** What a control shares with its options. */
	export interface ControlContext {
		kind: "segmented" | "select" | "chips";
		name: string;
		/** The values marked chosen. */
		chosen: readonly string[];
	}

	/** One choice of a control, labelled by its children. */
	export interface OptionProps {
		value: string;
		/**
		 * The choice's name; in a segmented control, children that are only a glyph keep this as
		 * the segment's hidden text and tooltip.
		 */
		label?: string;
		children?: TagProps<"label">["children"];
	}

	/** Every `Button` attribute, plus where the view is stored as the reader's default. */
	export interface SetDefaultProps extends Omit<TagProps<"button">, "formAction"> {
		/** The endpoint that stores the submitted fields for the reader. */
		action: string;
	}
}

/**
 * Renders the GET form. Each field reads its value from `url`, falling back to its default,
 * and every other parameter the URL holds rides along as a hidden field, so the filters and tab
 * the page shows survive a view change. Holding a {@link ViewOptions.Popover} it sits inline
 * behind its {@link ViewOptions.Trigger}; holding fields directly it stacks them in place.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 * @example
 * <ViewOptions id="monitors-view" url={request.url}>
 * 	<ViewOptions.Trigger>Display</ViewOptions.Trigger>
 * 	<ViewOptions.Popover aria-label="Display">
 * 		<ViewOptions.Field>
 * 			<ViewOptions.Label>Density</ViewOptions.Label>
 * 			<ViewOptions.Segmented name="density" defaultValue="compact">
 * 				<ViewOptions.Option value="compact">Compact</ViewOptions.Option>
 * 				<ViewOptions.Option value="comfortable">Comfortable</ViewOptions.Option>
 * 			</ViewOptions.Segmented>
 * 		</ViewOptions.Field>
 * 		<ViewOptions.Actions><ViewOptions.Apply>Apply</ViewOptions.Apply></ViewOptions.Actions>
 * 	</ViewOptions.Popover>
 * </ViewOptions>
 */
export function ViewOptions(handle: Handle<ViewOptions.Props, ViewOptions.Context>) {
	return () => {
		let { id, url = DEFAULT_URL, action, target, children, mix, ...rest } = handle.props;
		handle.context.set({ id, url, owned: new Set() });
		return (
			<form
				method="get"
				action={action}
				data-rmx-target={target}
				data-slot="view-options"
				{...rest}
				mix={mergeMix(
					[
						vstack({ gap: 3 }),
						minIs(0),
						when(`&:has(> [${PART}=popover])`, raw({ display: "inline-block" })),
					],
					mix,
				)}
			>
				{children}
				<CarriedParams />
			</form>
		);
	};
}

/**
 * The URL's other parameters as hidden fields. It renders after every field, so the names the
 * fields claimed are known and only the rest ride along.
 *
 * @param handle Runtime handle reading the form's context.
 * @returns The render function producing the hidden fields.
 */
function CarriedParams(handle: Handle) {
	return () => {
		let context = handle.context.get(ViewOptions) as ViewOptions.Context | undefined;
		if (!context) return null;
		return carriedParams(context.url, [...context.owned]).map(([name, value]) => (
			<input type="hidden" name={name} value={value} />
		));
	};
}

/**
 * The form's context as a part read it, or the defaults a part uses alone: a page with no
 * parameters.
 *
 * @param context What `handle.context.get(ViewOptions)` returned.
 * @returns The form's context.
 */
function formContext(context: unknown): ViewOptions.Context {
	return (
		(context as ViewOptions.Context | undefined) ?? {
			id: "view-options",
			url: DEFAULT_URL,
			owned: new Set(),
		}
	);
}

/**
 * The quiet button that opens the form's {@link ViewOptions.Popover}, led by a sliders glyph.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <ViewOptions.Trigger>Display</ViewOptions.Trigger>
 */
ViewOptions.Trigger = function ViewOptionsTrigger(handle: Handle<TagProps<"button">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = formContext(handle.context.get(ViewOptions));
		return (
			<Button
				variant="ghost"
				size="sm"
				commandfor={`${context.id}-popover`}
				command="toggle-popover"
				data-slot="view-options-trigger"
				{...rest}
				mix={mergeMix([fg("neutral"), weight(400), when("& > svg", fg("neutral.muted"))], mix)}
			>
				<SlidersHorizontalIcon size={16} aria-hidden="true" />
				{children}
			</Button>
		);
	};
};

/**
 * The popover holding the fields, anchored below the trigger's end; name it with `aria-label`.
 *
 * @param handle Runtime handle carrying the popover's props.
 * @returns The render function producing the popover.
 * @example <ViewOptions.Popover aria-label="Display">{fields}</ViewOptions.Popover>
 */
ViewOptions.Popover = function ViewOptionsPopover(handle: Handle<Omit<Popover.Props, "id">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = formContext(handle.context.get(ViewOptions));
		return (
			<Popover
				placement="bottom-end"
				role="dialog"
				data-view-options-part="popover"
				{...rest}
				id={`${context.id}-popover`}
				mix={mergeMix([p(3), is("18rem"), maxIs("calc(100vw - 2rem)"), vstack({ gap: 3 })], mix)}
			>
				{children}
			</Popover>
		);
	};
};

/**
 * One field as a row: its {@link ViewOptions.Label} at the start and its control at the end,
 * or the label above a {@link ViewOptions.Chips} control that wraps.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example <ViewOptions.Field><ViewOptions.Label>Grouping</ViewOptions.Label><ViewOptions.Select …/></ViewOptions.Field>
 */
ViewOptions.Field = function ViewOptionsField(
	handle: Handle<TagProps<"div">, ViewOptions.FieldContext>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		handle.context.set({ labelId: `${handle.id}-label`, controlId: `${handle.id}-control` });
		return (
			<div
				data-slot="view-options-field"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						justify("between"),
						gap(3),
						minIs(0),
						when(
							`&:has(> [${PART}=chips])`,
							raw({ flexDirection: "column", alignItems: "stretch", gap: "0.5rem" }),
						),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * A field's visible name, which labels its select or names its segmented or chip group.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the label.
 * @example <ViewOptions.Label>Density</ViewOptions.Label>
 */
ViewOptions.Label = function ViewOptionsLabel(handle: Handle<TagProps<"label">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let field = handle.context.get(ViewOptions.Field) as ViewOptions.FieldContext | undefined;
		return (
			<label
				id={field?.labelId}
				for={field?.controlId}
				data-slot="view-options-label"
				{...rest}
				mix={mergeMix([text("sm"), fg("neutral"), nowrap()], mix)}
			>
				{children}
			</label>
		);
	};
};

/**
 * The value a single-choice control shows: the URL's, else the control's default.
 *
 * @param url The page's current URL.
 * @param name The control's parameter.
 * @param defaultValue The control's default.
 * @returns The value to mark chosen.
 */
function chosen(url: URL | string, name: string, defaultValue: string): string {
	return paramValues(url, name)[0] ?? defaultValue;
}

/**
 * A single-choice field as a segmented control of native radios, so arrow keys move between
 * its {@link ViewOptions.Option}s and the chosen one submits under `name`.
 *
 * @param handle Runtime handle carrying the control's props.
 * @returns The render function producing the control.
 * @example <ViewOptions.Segmented name="layout" defaultValue="table">{options}</ViewOptions.Segmented>
 */
ViewOptions.Segmented = function ViewOptionsSegmented(
	handle: Handle<ViewOptions.SegmentedProps, ViewOptions.ControlContext>,
) {
	return () => {
		let { name, defaultValue, children, mix, ...rest } = handle.props;
		let form = formContext(handle.context.get(ViewOptions));
		let field = handle.context.get(ViewOptions.Field) as ViewOptions.FieldContext | undefined;
		form.owned.add(name);
		handle.context.set({ kind: "segmented", name, chosen: [chosen(form.url, name, defaultValue)] });
		return (
			<fieldset
				id={field?.controlId}
				aria-labelledby={field?.labelId}
				data-slot="view-options-segmented"
				data-name={name}
				{...rest}
				mix={mergeMix([m(0), border({ width: 0 }), segmentedTrack(), minIs(0)], mix)}
			>
				{children}
			</fieldset>
		);
	};
};

/**
 * A single-choice field with many choices (grouping, ordering) as a native select of
 * {@link ViewOptions.Option}s.
 *
 * @param handle Runtime handle carrying the select's props.
 * @returns The render function producing the select.
 * @example <ViewOptions.Select name="group" defaultValue="none">{options}</ViewOptions.Select>
 */
ViewOptions.Select = function ViewOptionsSelect(
	handle: Handle<ViewOptions.SelectProps, ViewOptions.ControlContext>,
) {
	return () => {
		let { name, defaultValue, children, mix, ...rest } = handle.props;
		let form = formContext(handle.context.get(ViewOptions));
		let field = handle.context.get(ViewOptions.Field) as ViewOptions.FieldContext | undefined;
		form.owned.add(name);
		handle.context.set({ kind: "select", name, chosen: [chosen(form.url, name, defaultValue)] });
		return (
			<Select
				id={field?.controlId}
				data-slot="view-options-select"
				{...rest}
				name={name}
				mix={mergeMix([is("10rem"), bs(8), minIs(0)], mix)}
			>
				{children}
			</Select>
		);
	};
};

/**
 * The visible properties as toggle chips: native checkboxes under one repeated name, behind
 * an empty value that keeps the parameter present when every chip is off. The URL's list wins
 * once the parameter is present, even empty; otherwise `defaultValue` shows.
 *
 * @param handle Runtime handle carrying the control's props.
 * @returns The render function producing the control.
 * @example <ViewOptions.Chips name="props" defaultValue={["status"]}>{options}</ViewOptions.Chips>
 */
ViewOptions.Chips = function ViewOptionsChips(
	handle: Handle<ViewOptions.ChipsProps, ViewOptions.ControlContext>,
) {
	return () => {
		let { name, defaultValue, children, mix, ...rest } = handle.props;
		let form = formContext(handle.context.get(ViewOptions));
		let field = handle.context.get(ViewOptions.Field) as ViewOptions.FieldContext | undefined;
		let present = new URL(form.url.toString(), "http://localhost").searchParams.has(name);
		form.owned.add(name);
		handle.context.set({
			kind: "chips",
			name,
			chosen: present ? paramValues(form.url, name) : defaultValue,
		});
		return (
			<fieldset
				id={field?.controlId}
				aria-labelledby={field?.labelId}
				data-slot="view-options-properties"
				data-view-options-part="chips"
				{...rest}
				mix={mergeMix(
					[m(0), p(0), border({ width: 0 }), flex(), flexWrap(), gap(1.5), minIs(0)],
					mix,
				)}
			>
				<input type="hidden" name={name} value="" />
				{children}
			</fieldset>
		);
	};
};

/**
 * One choice, drawn for the control it sits in: a segment wrapping a hidden radio, an
 * {@link Select.Option}, or a chip wrapping a hidden checkbox, marked chosen from the URL.
 *
 * @param handle Runtime handle carrying the choice.
 * @returns The render function producing the choice.
 * @example <ViewOptions.Option value="grid" label="Grid"><LayoutGridIcon /></ViewOptions.Option>
 */
ViewOptions.Option = function ViewOptionsOption(handle: Handle<ViewOptions.OptionProps>) {
	return () => {
		let { value, label, children } = handle.props;
		let control =
			handle.context.get(ViewOptions.Segmented) ??
			handle.context.get(ViewOptions.Select) ??
			handle.context.get(ViewOptions.Chips);
		let {
			kind = "select",
			name = "",
			chosen: picked = [],
		} = (control as ViewOptions.ControlContext | undefined) ?? {};
		let isChosen = picked.includes(value);

		if (kind === "select") {
			return (
				<Select.Option value={value} selected={isChosen}>
					{children ?? label}
				</Select.Option>
			);
		}

		if (kind === "chips") {
			return (
				<label
					data-slot="view-options-chip"
					mix={[
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						gap(1),
						bs(7),
						pi(2.5),
						rounded("full"),
						border({ width: 1, color: "neutral.border" }),
						text("xs"),
						weight(500),
						fg("neutral"),
						cursor("pointer"),
						nowrap(),
						hover(bg("neutral.bg-tint-hover")),
						has("input:checked", [bg("brand.tint"), border("brand.border"), fg("brand.emphasis")]),
						has("input:focus-visible", outline({ color: "brand.ring", offset: 2 })),
					]}
				>
					<input
						type="checkbox"
						name={name}
						value={value}
						defaultChecked={isChosen}
						mix={[visuallyHidden()]}
					/>
					{children ?? label}
				</label>
			);
		}

		return (
			<label
				title={label}
				data-slot="view-options-segment"
				mix={[
					interactiveTransition(),
					inlineFlex(),
					items("center"),
					justify("center"),
					gap(1.5),
					bs(7),
					pi(2),
					text("sm"),
					cursor("pointer"),
					nowrap(),
					segmentedItem({
						selected: "&:has(input:checked)",
						focused: "&:has(input:focus-visible)",
					}),
					when("& > svg", shrink(0)),
				]}
			>
				<input
					type="radio"
					name={name}
					value={value}
					defaultChecked={isChosen}
					mix={[visuallyHidden()]}
				/>
				{children ?? label}
				{children !== undefined && label !== undefined ? (
					<span mix={[visuallyHidden()]}>{label}</span>
				) : null}
			</label>
		);
	};
};

/**
 * The form's closing row of buttons, set at its end.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example <ViewOptions.Actions><ViewOptions.Apply>Apply</ViewOptions.Apply></ViewOptions.Actions>
 */
ViewOptions.Actions = function ViewOptionsActions(handle: Handle<TagProps<"div">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="view-options-actions"
				{...rest}
				mix={mergeMix([flex(), items("center"), justify("end"), gap(2)], mix)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The button that submits the form, applying the view to the URL.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <ViewOptions.Apply>Apply</ViewOptions.Apply>
 */
ViewOptions.Apply = function ViewOptionsApply(handle: Handle<TagProps<"button">>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<Button type="submit" size="sm" color="brand" data-slot="view-options-apply" {...rest}>
				{children}
			</Button>
		);
	};
};

/**
 * The quiet button that posts the same fields to `action`, which stores them as the reader's
 * default view.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <ViewOptions.SetDefault action="/settings/views/monitors">Set as default</ViewOptions.SetDefault>
 */
ViewOptions.SetDefault = function ViewOptionsSetDefault(
	handle: Handle<ViewOptions.SetDefaultProps>,
) {
	return () => {
		let { action, children, ...rest } = handle.props;
		return (
			<Button
				type="submit"
				variant="ghost"
				size="sm"
				formMethod="post"
				formAction={action}
				data-slot="view-options-default"
				{...rest}
			>
				{children}
			</Button>
		);
	};
};
