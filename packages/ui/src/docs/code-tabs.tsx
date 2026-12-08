/**
 * Tabs over code that mirrors a reader's choice — package manager, framework, language.
 * The tabs are radios switched by CSS, so they work without script; with a `syncKey`, a
 * small island switches every set sharing it and remembers the choice for the next page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { grid, gap } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import type { CSSStyles } from "../utils/css-styles.js";

import type { CodeTabsPersistence } from "./mixins/code-tabs-sync.js";

import { CodeTabsSync } from "./code-tabs-sync.js";
import { CODE_TABS_ATTRIBUTE } from "./mixins/code-tabs-sync.js";

/**
 * Radio name every set uses. Each set is its own `<form>`, which scopes the name to it, so
 * two sets on a page never share a group however alike their tabs are.
 */
const RADIO_NAME = "code-tab";

/** A tab strip whose set has no radio checked yet, where the first tab reads as chosen. */
const UNCHOSEN = `[${CODE_TABS_ATTRIBUTE}]:not(:has(input:checked)) > [data-slot="code-tabs-list"]`;

/** The marker a panel carries with its value, which the shown-panel rule matches. */
const PANEL = "data-code-tabs-panel";

/**
 * Prop types for {@link CodeTabs} and its parts.
 */
export namespace CodeTabs {
	/** What the set shares with its tabs. */
	export interface Context {
		/** The value of the tab to render checked; with none, the first tab reads as chosen. */
		selected?: string;
	}

	/** Native `<form>` attributes plus how the choice syncs, with `.List` and `.Panels` inside. */
	export interface Props extends TagProps<"form"> {
		/** Every set with this key on the page switches together, such as `package-manager`. */
		syncKey?: string;
		/**
		 * Where a synced choice is remembered between pages: `cookie` lets the server render
		 * it (read it with `readCodeTabsCookie` and pass `selected`), `local` restores it after
		 * hydration, and `none` only syncs this page. Defaults to `local`.
		 */
		persist?: CodeTabsPersistence;
		/**
		 * The value of the tab to render selected, such as the reader's remembered choice. With
		 * none, or one no tab has, the first tab reads as chosen.
		 */
		selected?: string;
	}

	/** Native `<div>` attributes; `aria-label` names the strip, such as "Package manager". */
	export interface ListProps extends TagProps<"div"> {}

	/** Native `<label>` attributes plus the value a sync key stores, with the tab's label. */
	export interface TabProps extends TagProps<"label"> {
		/** Stable across pages and sets, such as `bun`; the value a sync key remembers. */
		value: string;
	}

	/** Native `<div>` attributes, with one `.Panel` per tab as children. */
	export interface PanelsProps extends TagProps<"div"> {}

	/** Native `<div>` attributes plus the tab it belongs to, with what it shows. */
	export interface PanelProps extends TagProps<"div"> {
		/** The value of the `.Tab` that shows this panel. */
		value: string;
	}
}

/**
 * Renders the set as a `<form>`, which scopes its radios: a `.List` strip of tabs over the
 * `.Panels`, each `.Panel` shown while the tab with its value is checked. The panels share
 * one grid cell, so the set is as tall as its tallest panel and switching never moves the
 * page. The selected tab's underline grows in over 150ms, and holds still under reduced motion.
 *
 * @param handle Runtime handle carrying the set's props and providing the context.
 * @returns The render function producing the set.
 * @example
 * <CodeTabs syncKey="framework">
 * 	<CodeTabs.List aria-label={t("framework")}>
 * 		<CodeTabs.Tab value="remix">Remix</CodeTabs.Tab>
 * 		<CodeTabs.Tab value="hono">Hono</CodeTabs.Tab>
 * 	</CodeTabs.List>
 * 	<CodeTabs.Panels>
 * 		<CodeTabs.Panel value="remix"><CodeBlock language="tsx" code={root} labels={labels} /></CodeTabs.Panel>
 * 		<CodeTabs.Panel value="hono"><CodeBlock language="ts" code={app} labels={labels} /></CodeTabs.Panel>
 * 	</CodeTabs.Panels>
 * </CodeTabs>
 */
export function CodeTabs(handle: Handle<CodeTabs.Props, CodeTabs.Context>) {
	return () => {
		let { children, mix, persist = "local", selected, syncKey, ...rest } = handle.props;
		handle.context.set({ selected });

		return (
			<form
				{...rest}
				data-slot="code-tabs"
				{...{ [CODE_TABS_ATTRIBUTE]: syncKey ?? "" }}
				mix={mergeMix([grid(), gap(2), minIs(0)], mix)}
			>
				{children}
				{syncKey ? <CodeTabsSync syncKey={syncKey} persist={persist} /> : null}
			</form>
		);
	};
}

/**
 * The strip of tabs as a radio group, scrolling sideways when it outgrows the column.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the strip.
 */
CodeTabs.List = function CodeTabsList(handle: Handle<CodeTabs.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				role="radiogroup"
				{...rest}
				data-slot="code-tabs-list"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							minInlineSize: 0,
							overflowX: "auto",
							scrollbarWidth: "thin",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One tab: a visually hidden radio carrying its value inside the label the reader clicks,
 * checked when it is the set's `selected` value.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the tab.
 */
CodeTabs.Tab = function CodeTabsTab(handle: Handle<CodeTabs.TabProps>) {
	return () => {
		let { children, mix, value, ...rest } = handle.props;
		let { selected } = (handle.context.get(CodeTabs) as CodeTabs.Context | undefined) ?? {};
		return (
			<label
				{...rest}
				data-slot="code-tabs-tab"
				mix={mergeMix([text("sm"), weight("medium"), tabRules()], mix)}
			>
				<input
					type="radio"
					name={RADIO_NAME}
					value={value}
					defaultChecked={value === selected}
					mix={[visuallyHidden()]}
				/>
				{children}
			</label>
		);
	};
};

/**
 * The stack of panels, every one in the same grid cell.
 *
 * @param handle Runtime handle carrying the stack's props.
 * @returns The render function producing the stack.
 */
CodeTabs.Panels = function CodeTabsPanels(handle: Handle<CodeTabs.PanelsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div {...rest} data-slot="code-tabs-panels" mix={mergeMix([grid(), minIs(0)], mix)} />;
	};
};

/**
 * What one tab shows, usually a `CodeBlock`, visible while that tab is checked; while no tab
 * is checked the first panel shows.
 *
 * @param handle Runtime handle carrying the panel's props.
 * @returns The render function producing the panel.
 */
CodeTabs.Panel = function CodeTabsPanel(handle: Handle<CodeTabs.PanelProps>) {
	return () => {
		let { mix, value, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="code-tabs-panel"
				{...{ [PANEL]: value }}
				mix={mergeMix([panelRules(value)], mix)}
			/>
		);
	};
};

/**
 * A tab label's rules in one block, so its checked, focused and reduced-motion states
 * resolve by specificity: muted until checked, with an underline that grows from the
 * centre when its radio is checked. The first tab reads as checked while no radio is.
 */
function tabRules() {
	return raw({
		position: "relative",
		flexShrink: 0,
		paddingBlock: "0.5rem",
		paddingInline: "0.75rem",
		whiteSpace: "nowrap",
		cursor: "pointer",
		color: "var(--ui-neutral-fg)",
		transition: "color 150ms ease-out",
		"&::after": {
			content: '""',
			position: "absolute",
			insetInline: "0.5rem",
			insetBlockEnd: 0,
			blockSize: "2px",
			borderRadius: "1px",
			backgroundColor: "var(--ui-brand-fg)",
			transform: "scaleX(0)",
			transition: "transform 150ms ease-out",
		},
		"&:hover": { color: "var(--ui-neutral-fg-emphasis)" },
		"&:has(input:checked)": { color: "var(--ui-neutral-fg-emphasis)" },
		"&:has(input:checked)::after": { transform: "scaleX(1)" },
		[`${UNCHOSEN} > &:first-child`]: { color: "var(--ui-neutral-fg-emphasis)" },
		[`${UNCHOSEN} > &:first-child::after`]: { transform: "scaleX(1)" },
		"&:has(input:focus-visible)": {
			outline: "2px solid var(--ui-brand-ring)",
			outlineOffset: "-2px",
			borderRadius: "0.375rem",
		},
		"@media (prefers-reduced-motion: reduce)": {
			transition: "none",
			"&::after": { transition: "none" },
		},
	});
}

/**
 * A panel's rules: every panel fills the one shared cell and stays laid out while hidden,
 * which sizes the stack to the tallest; `visibility` keeps a hidden panel out of the
 * accessibility tree and the tab order, and the panel shows while the radio with its value
 * is checked, or while none is and it comes first. Its last child stretches so every
 * panel's frame ends on one edge.
 *
 * @param value The value of the tab that shows the panel.
 */
function panelRules(value: string) {
	let checked = `input[type="radio"][value=${JSON.stringify(value)}]:checked`;
	let shown = `&:is([${CODE_TABS_ATTRIBUTE}]:has(${checked}) *), &:is([${CODE_TABS_ATTRIBUTE}]:not(:has(input:checked)) *):first-child`;
	let rules: CSSStyles = {
		gridArea: "1 / 1",
		display: "flex",
		flexDirection: "column",
		minInlineSize: 0,
		visibility: "hidden",
		"& > :last-child": { flexGrow: 1 },
	};
	rules[shown] = { visibility: "visible" };
	return raw(rules);
}
