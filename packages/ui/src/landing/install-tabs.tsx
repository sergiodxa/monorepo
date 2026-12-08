/**
 * Package-manager or language chooser plus a command row. Switching dialects
 * uses a radio group and CSS — no JavaScript — so the selected command stays
 * copyable with the platform alone. Every label and command string is a prop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, borderEdge, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { cursor, raw, mergeMix } from "@sdxc/u/general";
import { basis, flex, flexWrap, gap, hidden, items, justify } from "@sdxc/u/layout";
import { overflow, overflowX } from "@sdxc/u/overflow";
import { minIs, p } from "@sdxc/u/size";
import { precededBy } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";

/**
 * Prop types for {@link InstallTabs} and its compound parts.
 */
export namespace InstallTabs {
	/**
	 * Value {@link InstallTabs} provides so nested options share one radio name.
	 */
	export interface Context {
		/** Radio `name` every option in this strip writes. */
		name: string;
	}

	/**
	 * Props accepted by {@link InstallTabs}.
	 */
	export interface Props extends TagProps<"form"> {
		/**
		 * Shared `name` for the radio group that switches dialects. Required so
		 * multiple strips on one page stay independent.
		 */
		name: string;
		/** Accessible name for the strip. Required — the library ships no copy. */
		"aria-label": string;
		/** One or more {@link InstallTabs.Option} dialects. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link InstallTabs.Option}.
	 */
	export interface OptionProps extends TagProps<"div"> {
		/** Radio value written for this dialect. */
		value: string;
		/**
		 * Marks this dialect as the initially selected one. Only one option in
		 * a strip should pass `defaultChecked`.
		 */
		defaultChecked?: boolean;
		/** The dialect's {@link InstallTabs.Label} and {@link InstallTabs.Panel}. */
		children: RemixNode;
	}

	/** What {@link InstallTabs.Option} resolves for its parts. */
	export interface OptionContext {
		/** Id of the option's radio, which its label points at. */
		inputId: string;
	}
}

/**
 * Renders a radio-driven dialect strip. Nest {@link InstallTabs.Option}
 * children; the checked option's command row reveals via CSS.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props and providing
 * {@link InstallTabs.Context}.
 * @returns The render function producing the strip's markup.
 * @example
 * <InstallTabs name="pkg" aria-label={t("install.label")}>
 * 	<InstallTabs.Option value="bun" defaultChecked>
 * 		<InstallTabs.Label>bun</InstallTabs.Label>
 * 		<InstallTabs.Panel>
 * 			<InstallTabs.Command>bun add @sdxc/ui</InstallTabs.Command>
 * 			{copyButton}
 * 		</InstallTabs.Panel>
 * 	</InstallTabs.Option>
 * </InstallTabs>
 */
export function InstallTabs(handle: Handle<InstallTabs.Props, InstallTabs.Context>) {
	return () => {
		let { mix, name, ...rest } = handle.props;

		handle.context.set({ name });

		return (
			<form
				{...rest}
				data-slot="install-tabs"
				data-name={name}
				mix={mergeMix(
					[
						flex(),
						flexWrap("wrap"),
						overflow("hidden"),
						rounded("lg"),
						border({ color: "neutral", width: 1, style: "solid" }),
						bg(),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One dialect: a hidden radio, then its {@link InstallTabs.Label} and
 * {@link InstallTabs.Panel}. Every option's label lines up in the tab row, and its panel shows
 * under the row while the option's radio is checked.
 *
 * @param handle Runtime handle carrying the option's props.
 * @returns The render function producing the option's markup.
 */
InstallTabs.Option = function InstallTabsOption(
	handle: Handle<InstallTabs.OptionProps, InstallTabs.OptionContext>,
) {
	return () => {
		let { children, defaultChecked, mix, value, ...rest } = handle.props;
		let context = handle.context.get(InstallTabs) as InstallTabs.Context | undefined;
		let groupName = context?.name ?? "install-tabs";
		let inputId = `${groupName}-${value}`;
		handle.context.set({ inputId });

		return (
			<div
				{...rest}
				data-slot="install-tabs-option"
				data-value={value}
				mix={mergeMix(raw({ display: "contents" }), mix)}
			>
				<input
					type="radio"
					name={groupName}
					id={inputId}
					value={value}
					defaultChecked={defaultChecked}
					mix={[visuallyHidden()]}
				/>
				{children}
			</div>
		);
	};
};

/** The radio id of the option a part sits in, or a placeholder for a lone part. */
function optionInputId(handle: Handle<object>): string {
	let context = handle.context.get(InstallTabs.Option) as InstallTabs.OptionContext | undefined;
	return context?.inputId ?? "install-tabs-option";
}

/**
 * The dialect's tab in the row across the strip's top, underlined in the brand while its
 * option is selected.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the tab.
 * @example <InstallTabs.Label>bun</InstallTabs.Label>
 */
InstallTabs.Label = function InstallTabsLabel(handle: Handle<TagProps<"label">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<label
				{...rest}
				htmlFor={optionInputId(handle)}
				data-slot="install-tabs-label"
				mix={mergeMix(
					[
						raw({ order: -1 }),
						p(2, 3),
						fg("neutral"),
						text("sm"),
						weight("medium"),
						cursor("pointer"),
						borderEdge("block-end", { color: "transparent", width: 2, style: "solid" }),
						transition("color, border-color"),
						precededBy("input:checked", [
							fg("brand"),
							borderEdge("block-end", { color: "brand", width: 2, style: "solid" }),
						]),
						precededBy("input:focus-visible", outline({ color: "brand.ring", offset: -2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The row under the tabs that shows while its option is selected: the
 * {@link InstallTabs.Command} at the start and any control written after it, such as a copy
 * button, at the end.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 * @example
 * <InstallTabs.Panel>
 * 	<InstallTabs.Command>bun add @sdxc/ui</InstallTabs.Command>
 * </InstallTabs.Panel>
 */
InstallTabs.Panel = function InstallTabsPanel(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="install-tabs-panel"
				mix={mergeMix(
					[
						basis("100%"),
						hidden(),
						items("center"),
						justify("between"),
						gap(3),
						p(2, 2, 2, 3),
						borderEdge("block-start", { color: "neutral", width: 1, style: "solid" }),
						precededBy("input:checked", raw({ display: "flex" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The command itself in mono, scrolling sideways inside the row when it outgrows it. Its id
 * is the option's radio id plus `-value`, so a copy button can name it as its source.
 *
 * @param handle Runtime handle carrying the host `<code>`'s props.
 * @returns The render function producing the command.
 * @example <InstallTabs.Command>bun add @sdxc/ui</InstallTabs.Command>
 */
InstallTabs.Command = function InstallTabsCommand(handle: Handle<TagProps<"code">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<code
				id={`${optionInputId(handle)}-value`}
				{...rest}
				data-slot="install-tabs-command"
				mix={mergeMix(
					[font("mono"), text("sm"), fg("neutral.emphasis"), minIs(0), overflowX("auto")],
					mix,
				)}
			/>
		);
	};
};
