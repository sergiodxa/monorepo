/**
 * One group of settings as composable parts: a header (title, actions, description) beside or
 * above a bordered card of 1px-ruled rows. A section saves one way only: `"explicit"` with its
 * own primary Save, `"instant"` for switches, or `"none"` for a table or list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, hstack, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { balance, pretty, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";

import { submitOnChange } from "./mixins/submit-on-change.js";
import { SaveShortcut } from "./save-bar.js";

/** Container the card measures, so a row stacks in a narrow pane as well as on a phone. */
const CARD_CONTAINER = "ui-settings-card";

/** Container the section measures to put its heading beside the card. */
const SECTION_CONTAINER = "ui-settings-section";

/** A card wide enough for a split row's label beside its control. */
const WIDE_CARD = `@container ${CARD_CONTAINER} (min-width: 32rem)`;

/** A section wide enough for a `"beside"` heading. */
const WIDE_SECTION = `@container ${SECTION_CONTAINER} (min-width: 48rem)`;

/** HTTP method a section's form falls back to, since saving changes state. */
const DEFAULT_METHOD = "post";

/** How a section saves when `save` is omitted. */
const DEFAULT_SAVE: SettingsSection.SaveMode = "explicit";

/** Where the heading sits when `heading` is omitted. */
const DEFAULT_HEADING: SettingsSection.Heading = "above";

/** How a row lays out when `layout` is omitted. */
const DEFAULT_ROW_LAYOUT: SettingsSection.RowLayout = "split";

/** Selects a row's help line by the marker the row owns, so a caller's own `data-slot` keeps the layout. */
const HELP = '[data-settings-section-part="help"]';

/** Selects a row's label. */
const LABEL = '[data-settings-section-part="label"]';

/** Selects a row's leading visual. */
const MEDIA = '[data-settings-section-part="media"]';

/** Selects a row's control. */
const CONTROL = '[data-settings-section-part="control"]';

/** Selects the section's header, the first column of a `"beside"` section. */
const HEADER = '[data-settings-section-part="header"]';

/** Selects a card's children that take part in its rules: every child a reader sees. */
const RULED = ':not(input[type="hidden"], [hidden], noscript, template, script)';

/**
 * Prop types for {@link SettingsSection} and its parts.
 */
export namespace SettingsSection {
	/**
	 * How the section's changes persist. Typed inputs save explicitly, so a half-typed
	 * value never applies; switches save the moment they flip. Mixing them in one section
	 * leaves a person unsure what is saved, so a section picks one; a section holding a table
	 * or list whose rows act on their own saves nothing.
	 */
	export type SaveMode = "explicit" | "instant" | "none";

	/** Where the heading sits: above the card, or in a column beside it on a wide container. */
	export type Heading = "above" | "beside";

	/**
	 * Where a row's label sits against its control. `"action"` puts a button that acts at once
	 * at the row's end, centred on it; `"action-below"` puts it under the text.
	 */
	export type RowLayout = "split" | "stacked" | "inline-switch" | "action" | "action-below";

	/** Props accepted by {@link SettingsSection}; its children are the header and the card. */
	export interface Props extends TagProps<"section"> {
		/** @default "explicit" */
		save?: SaveMode;
		/** @default "above" */
		heading?: Heading;
	}

	/** What the section shares with its parts. */
	export interface Context {
		save: SaveMode;
		/** The title's id, which names the section. */
		titleId: string;
	}

	/** Every native `<header>` attribute; holds the title, actions and description. */
	export interface HeaderProps extends TagProps<"header"> {}

	/** Every native `<h2>` attribute; holds the section's title. */
	export interface TitleProps extends TagProps<"h2"> {}

	/** Every native `<div>` attribute; holds controls on the title's row, such as "Invite member". */
	export interface ActionsProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute; holds what the section is for, in a sentence. */
	export interface DescriptionProps extends TagProps<"p"> {}

	/** Every native `<form>` attribute; omit `action` to submit to the current URL. */
	export interface FormProps extends TagProps<"form"> {}

	/** Every native `<div>` attribute; the card of a section whose controls submit on their own. */
	export interface CardProps extends TagProps<"div"> {}

	/** Every native `<footer>` attribute; holds the Save button and its status. */
	export interface FooterProps extends TagProps<"footer"> {}

	/** Every {@link Button} prop; its text is the button's, such as "Save". */
	export type SaveProps = Button.Props;

	/** Props accepted by {@link SettingsSection.Row}; its children are the row's parts. */
	export interface RowProps extends TagProps<"div"> {
		/**
		 * `"split"` puts the label at the start and the control at the end, stacking under
		 * 32rem; `"stacked"` puts the control under the label; `"inline-switch"` keeps a
		 * small control at the end at every width; `"action"` gives the text the row's width
		 * and puts a button that acts at once at its end, stacking under the text below 32rem;
		 * `"action-below"` always puts that button under the text.
		 *
		 * @default "split"
		 */
		layout?: RowLayout;
	}

	/** What a row shares with its parts. */
	export interface RowContext {
		layout: RowLayout;
	}

	/** Every native `<div>` attribute; holds the icon, logo or avatar that leads the row. */
	export interface MediaProps extends TagProps<"div"> {}

	/** Every native `<label>` attribute; with `for` it is a `<label>`, else a `<div>`. */
	export interface LabelProps extends TagProps<"label"> {}

	/** Every native `<p>` attribute; holds what the setting changes, in a sentence. */
	export interface HelpProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute; holds the row's control. */
	export interface ControlProps extends TagProps<"div"> {}
}

/**
 * Renders the section, laying out its {@link SettingsSection.Header} above the card, or with
 * `heading="beside"` in a 16rem column beside it from 48rem of section width. The save mode
 * reaches the card, which adds the ⌘S shortcut or the instant-save island to match.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the section's markup.
 * @example
 * <SettingsSection save="explicit">
 * 	<SettingsSection.Header><SettingsSection.Title>Monitor defaults</SettingsSection.Title></SettingsSection.Header>
 * 	<SettingsSection.Form action="/settings/monitors">
 * 		<SettingsSection.Row>
 * 			<SettingsSection.Label for="interval">Check interval</SettingsSection.Label>
 * 			<SettingsSection.Control><Select id="interval" name="interval">…</Select></SettingsSection.Control>
 * 		</SettingsSection.Row>
 * 		<SettingsSection.Footer><SettingsSection.Save>Save</SettingsSection.Save></SettingsSection.Footer>
 * 	</SettingsSection.Form>
 * </SettingsSection>
 */
export function SettingsSection(handle: Handle<SettingsSection.Props, SettingsSection.Context>) {
	return () => {
		let { save = DEFAULT_SAVE, heading = DEFAULT_HEADING, children, mix, ...rest } = handle.props;
		let titleId = `${handle.id}-title`;
		handle.context.set({ save, titleId });

		return (
			<section
				aria-labelledby={titleId}
				data-slot="settings-section"
				{...rest}
				data-save={save}
				data-heading={heading}
				mix={mergeMix([container(SECTION_CONTAINER)], mix)}
			>
				<div
					mix={[
						raw({ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }),
						heading === "beside"
							? when(
									WIDE_SECTION,
									raw({
										gridTemplateColumns: "minmax(0, 16rem) minmax(0, 1fr)",
										gap: "2rem",
										alignItems: "start",
										[`& > :not(${HEADER})`]: { gridColumn: "2" },
										[`& > ${HEADER}`]: { gridColumn: "1" },
									}),
								)
							: [],
					]}
				>
					{children}
				</div>
			</section>
		);
	};
}

/** The section's resolved settings, or the defaults for a part rendered alone. */
function sectionContext(handle: Pick<Handle, "context" | "id">): SettingsSection.Context {
	return (
		(handle.context.get(SettingsSection) as SettingsSection.Context | undefined) ?? {
			save: DEFAULT_SAVE,
			titleId: `${handle.id}-title`,
		}
	);
}

/**
 * The section's header: the title with its actions at the end of its row, wrapping under the
 * title when the container is too narrow for both, and the description under them.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header.
 * @example
 * <SettingsSection.Header>
 * 	<SettingsSection.Title>Members</SettingsSection.Title>
 * 	<SettingsSection.Actions><Button size="sm">Invite member</Button></SettingsSection.Actions>
 * </SettingsSection.Header>
 */
SettingsSection.Header = function SettingsSectionHeader(
	handle: Handle<SettingsSection.HeaderProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="settings-header"
				{...rest}
				data-settings-section-part="header"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							columnGap: "1rem",
							rowGap: "0.25rem",
						}),
						minIs(0),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The section's `<h2>`, which names the section.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 * @example <SettingsSection.Title>Monitor defaults</SettingsSection.Title>
 */
SettingsSection.Title = function SettingsSectionTitle(handle: Handle<SettingsSection.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { titleId } = sectionContext(handle);
		return (
			<h2
				id={titleId}
				data-slot="settings-title"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						raw({ flex: "1 1 auto" }),
						minIs(0),
						text("base"),
						weight("semibold"),
						fg("neutral.emphasis"),
						balance(),
					],
					mix,
				)}
			>
				{children}
			</h2>
		);
	};
};

/**
 * Controls on the title's row, at its end, such as an "Invite member" button.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the actions.
 * @example <SettingsSection.Actions><Button size="sm">Add domain</Button></SettingsSection.Actions>
 */
SettingsSection.Actions = function SettingsSectionActions(
	handle: Handle<SettingsSection.ActionsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="settings-actions"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center" }),
						raw({ flexWrap: "wrap", flex: "0 1 auto" }),
						minIs(0),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One sentence under the title on its own line, in the muted colour.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the description.
 * @example <SettingsSection.Description>Applied to every new monitor.</SettingsSection.Description>
 */
SettingsSection.Description = function SettingsSectionDescription(
	handle: Handle<SettingsSection.DescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="settings-description"
				{...rest}
				mix={mergeMix(
					[m(0), raw({ flexBasis: "100%" }), text("sm"), fg("neutral.muted"), pretty()],
					mix,
				)}
			/>
		);
	};
};

/**
 * A card's box and the 1px rules between the rows and footer it holds. A page whose own
 * background is tinted lifts its cards off it through `--ui-settings-card-bg`.
 */
function cardMix() {
	return [
		container(CARD_CONTAINER),
		minIs(0),
		vstack({ gap: 0, align: "stretch" }),
		rounded("lg"),
		border({ color: "neutral", width: 1 }),
		bg("var(--ui-settings-card-bg, var(--ui-bg, Canvas))"),
		overflow("hidden"),
		raw({
			[`& > ${RULED} ~ ${RULED}`]: {
				borderBlockStart: "1px solid var(--ui-neutral-border)",
			},
		}),
	];
}

/**
 * The card as a `<form>` posting the section's controls. An explicit section's form answers
 * ⌘S while focus is in it; an instant one submits whenever a control changes. Hidden inputs,
 * rows and the footer go inside in the order written.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 * @example
 * <SettingsSection.Form action="/settings/monitors">
 * 	<input type="hidden" name="intent" value="defaults" />
 * 	<SettingsSection.Row>…</SettingsSection.Row>
 * </SettingsSection.Form>
 */
SettingsSection.Form = function SettingsSectionForm(handle: Handle<SettingsSection.FormProps>) {
	return () => {
		let { method = DEFAULT_METHOD, children, mix, ...rest } = handle.props;
		let { save } = sectionContext(handle);
		return (
			<form data-slot="settings-card" {...rest} method={method} mix={mergeMix(cardMix(), mix)}>
				{children}
				{save === "explicit" ? <SaveShortcut /> : null}
				{save === "instant" ? <SettingsInstantSave /> : null}
			</form>
		);
	};
};

/**
 * The card as a plain container, for a section holding a table or list, or one whose
 * controls submit on their own.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card.
 * @example <SettingsSection.Card><Table.Container>…</Table.Container></SettingsSection.Card>
 */
SettingsSection.Card = function SettingsSectionCard(handle: Handle<SettingsSection.CardProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="settings-card" {...rest} mix={mergeMix(cardMix(), mix)} />;
	};
};

/**
 * An explicit section's footer on the card's tint: the Save button at the start, then
 * anything after it, such as a `SaveStatus`.
 *
 * @param handle Runtime handle carrying the footer's props.
 * @returns The render function producing the footer.
 * @example
 * <SettingsSection.Footer>
 * 	<SettingsSection.Save>Save</SettingsSection.Save>
 * </SettingsSection.Footer>
 */
SettingsSection.Footer = function SettingsSectionFooter(
	handle: Handle<SettingsSection.FooterProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<footer
				data-slot="settings-footer"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 3, align: "center" }),
						raw({ flexWrap: "wrap" }),
						p(3, 4),
						bg("neutral.bg-tint"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The section's submit button in the brand's solid colour. In an instant section, which saves
 * through script, it shows only to a browser running none, on a ruled row of its own.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <SettingsSection.Save>Save</SettingsSection.Save>
 */
SettingsSection.Save = function SettingsSectionSave(handle: Handle<SettingsSection.SaveProps>) {
	return () => {
		let { save } = sectionContext(handle);
		let button = <Button type="submit" color="brand" variant="solid" size="sm" {...handle.props} />;
		if (save !== "instant") return button;
		return (
			<noscript>
				<div
					mix={[p(3, 4), borderEdge("block-start", { color: "neutral", width: 1, style: "solid" })]}
				>
					{button}
				</div>
			</noscript>
		);
	};
};

/**
 * Renders one setting: a {@link SettingsSection.Label} and optional
 * {@link SettingsSection.Help} beside or above its {@link SettingsSection.Control}. A row reads
 * its card's width, so it stacks in a narrow pane as well as on a phone.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <SettingsSection.Row>
 * 	<SettingsSection.Label for="alert-email">Alert email</SettingsSection.Label>
 * 	<SettingsSection.Help>Where down alerts go.</SettingsSection.Help>
 * 	<SettingsSection.Control><Input id="alert-email" name="alertEmail" type="email" /></SettingsSection.Control>
 * </SettingsSection.Row>
 */
SettingsSection.Row = function SettingsSectionRow(
	handle: Handle<SettingsSection.RowProps, SettingsSection.RowContext>,
) {
	return () => {
		let { layout = DEFAULT_ROW_LAYOUT, mix, ...rest } = handle.props;
		handle.context.set({ layout });

		return (
			<div
				data-slot="settings-row"
				{...rest}
				data-layout={layout}
				mix={mergeMix([p(4), rowGrid(layout)], mix)}
			/>
		);
	};
};

/**
 * Lays out a row's parts on a grid. One column stacks the label, help and control with the
 * control 0.5rem under the text; a second column, from 32rem of card width for a split or
 * action row and always for an inline switch, holds the control beside the text, spanning it.
 * A lone split label centres on its control; with help, the label keeps to the control's top.
 * Media takes a first column of its own; a lone label beside it centres on it. The label and
 * its help stay together beside something taller: at its top in a split row, else at its middle.
 */
function rowGrid(layout: SettingsSection.RowLayout) {
	let beside = {
		gridTemplateColumns:
			layout === "split" ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr) auto",
		[`& > ${CONTROL}`]: { gridColumn: "2", gridRow: "1", marginBlockStart: "0" },
		[`&:has(> ${HELP}) > ${CONTROL}`]: { gridRow: "1 / span 2" },
		...(layout === "split" ? { [`&:has(> ${HELP})`]: { gridTemplateRows: "auto 1fr" } } : {}),
	};
	let besideMedia = {
		[`&:has(> ${MEDIA})`]: { gridTemplateColumns: `auto ${beside.gridTemplateColumns}` },
		[`&:has(> ${MEDIA}) > ${CONTROL}`]: {
			gridColumn: "3",
			gridRow: "1 / span 2",
			alignSelf: "center",
			marginInlineStart: "0.75rem",
		},
		[`&:not(:has(> ${HELP})) > ${MEDIA}${MEDIA}`]: { gridRow: "1" },
		[`&:has(> ${MEDIA}):not(:has(> ${HELP})) > ${CONTROL}`]: { gridRow: "1" },
	};
	return [
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			columnGap: "1.5rem",
			alignItems: "start",
			[`& > ${LABEL}`]: { minInlineSize: "0" },
			[`& > ${HELP}`]: { minInlineSize: "0", marginBlockStart: "0.125rem", alignSelf: "start" },
			[`&:has(> ${HELP}) > ${LABEL}`]: { alignSelf: "end" },
			[`& > ${CONTROL}`]: { marginBlockStart: "0.5rem" },
		}),
		layout === "split" ? when(`&:not(:has(> ${HELP}))`, raw({ alignItems: "center" })) : [],
		layout === "action" || layout === "action-below" ? raw({ justifyItems: "start" }) : [],
		layout === "inline-switch" ? raw({ ...beside, alignItems: "center" }) : [],
		layout === "split" || layout === "action" ? when(WIDE_CARD, raw(beside)) : [],
		raw({
			[`&:has(> ${MEDIA})`]: {
				gridTemplateColumns: "auto minmax(0, 1fr)",
				columnGap: "0.75rem",
			},
			[`&:has(> ${MEDIA}) > *`]: { gridColumn: "2" },
			[`& > ${MEDIA}${MEDIA}`]: { gridColumn: "1", gridRow: "1 / span 2" },
			[`&:has(> ${MEDIA}):not(:has(> ${HELP})) > :not(${CONTROL})`]: { alignSelf: "center" },
		}),
		layout === "inline-switch" ? raw(besideMedia) : [],
		layout === "split" || layout === "action" ? when(WIDE_CARD, raw(besideMedia)) : [],
	];
}

/**
 * What leads a row that stands for a record, such as a device's icon, an app's logo or a
 * person's avatar. It keeps its own size in a column before the text, and the row's control
 * centres on the whole row beside it.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the media.
 * @example
 * <SettingsSection.Row layout="action">
 * 	<SettingsSection.Media><Avatar size="md">…</Avatar></SettingsSection.Media>
 * 	<SettingsSection.Label>Ada Lovelace</SettingsSection.Label>
 * 	<SettingsSection.Help>ada@acme.dev</SettingsSection.Help>
 * 	<SettingsSection.Control><Button size="sm">Remove</Button></SettingsSection.Control>
 * </SettingsSection.Row>
 */
SettingsSection.Media = function SettingsSectionMedia(handle: Handle<SettingsSection.MediaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="settings-row-media"
				{...rest}
				data-settings-section-part="media"
				mix={mergeMix([hstack({ align: "center" }), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * A row's label: a `<label>` when `for` names the control, else a `<div>` for a control named
 * through `aria-labelledby`, such as a `Switch`, which takes the label's `id`.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the label.
 * @example <SettingsSection.Label for="alert-email">Alert email</SettingsSection.Label>
 */
SettingsSection.Label = function SettingsSectionLabel(handle: Handle<SettingsSection.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let labelMix = mergeMix(
			[text("sm"), weight("medium"), fg("neutral.emphasis"), raw({ overflowWrap: "anywhere" })],
			mix,
		);
		if (rest.for !== undefined) {
			return (
				<label
					data-slot="settings-row-label"
					{...rest}
					data-settings-section-part="label"
					mix={labelMix}
				/>
			);
		}
		let { for: _for, form: _form, ...divProps } = rest;
		return (
			<div
				data-slot="settings-row-label"
				{...(divProps as TagProps<"div">)}
				data-settings-section-part="label"
				mix={labelMix as TagProps<"div">["mix"]}
			/>
		);
	};
};

/**
 * Help under a row's label: what the setting changes, in a sentence. Give it an `id` for the
 * control's `aria-describedby`.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the help.
 * @example <SettingsSection.Help id="email-help">Where down alerts go.</SettingsSection.Help>
 */
SettingsSection.Help = function SettingsSectionHelp(handle: Handle<SettingsSection.HelpProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="settings-row-help"
				{...rest}
				data-settings-section-part="help"
				mix={mergeMix(
					[m(0), text("sm"), fg("neutral.muted"), pretty(), raw({ overflowWrap: "anywhere" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * A row's control. In an `"action"` row on a wide card it is one small-text line tall, so the
 * button centres on the whole row.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the control.
 * @example <SettingsSection.Control><Switch name="weekly" aria-labelledby="weekly" /></SettingsSection.Control>
 */
SettingsSection.Control = function SettingsSectionControl(
	handle: Handle<SettingsSection.ControlProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let layout =
			(handle.context.get(SettingsSection.Row) as SettingsSection.RowContext | undefined)?.layout ??
			DEFAULT_ROW_LAYOUT;
		return (
			<div
				data-slot="settings-row-control"
				{...rest}
				data-settings-section-part="control"
				mix={mergeMix([minIs(0), layout === "action" ? raw({ alignSelf: "center" }) : []], mix)}
			/>
		);
	};
};

/**
 * Client island: what makes an instant section save as it changes, attaching
 * `submitOnChange()` to the enclosing form so every flipped control submits it.
 *
 * @example
 * <form method="post"><Switch name="weekly" /><SettingsInstantSave /></form>
 */
export const SettingsInstantSave: EntryComponent<{}> = clientEntry(
	"@sdxc/ui/app/settings-section#SettingsInstantSave",
	function SettingsInstantSave() {
		return () => <span hidden data-slot="settings-instant-save" mix={[submitOnChange()]} />;
	},
);
