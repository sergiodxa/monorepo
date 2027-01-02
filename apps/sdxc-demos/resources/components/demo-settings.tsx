/**
 * The settings sections the demo apps repeat on every settings screen, assembled from
 * `@sdxc/ui/app`'s settings section parts. Each screen hands over its title, form and rows'
 * copy, and these lay the parts out the same way everywhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app/settings-section";

/** Props for {@link DemoSettingsSection}. */
export namespace DemoSettingsSection {
	/** The form the section's card becomes. */
	export interface Form {
		/** Where the section submits; the current URL when omitted. */
		action?: string;
		method?: "get" | "post";
		/** Hidden inputs submitted with the section, such as an intent. */
		fields?: RemixNode;
	}

	export interface Props {
		id?: string;
		title: RemixNode;
		description?: RemixNode;
		/** Controls at the end of the title's row, such as "Invite member". */
		actions?: RemixNode;
		/** @default "explicit" */
		save?: SettingsSection.SaveMode;
		/** @default "above" */
		heading?: SettingsSection.Heading;
		/** Turns the card into a form; without it the card is a plain container. */
		form?: Form;
		/** The Save button's text, for a section that saves. */
		saveLabel?: string;
		/** What follows Save in an explicit section's footer, such as a `SaveStatus`. */
		footer?: RemixNode;
		mix?: TagProps<"section">["mix"];
		children?: RemixNode;
	}
}

/**
 * One settings section: its header, then a card holding the rows that ends in a Save footer
 * when the section saves explicitly, or a no-script Save when it saves as it changes.
 *
 * @example
 * <DemoSettingsSection title="Publication" form={{ action: "/settings" }} saveLabel="Save"><DemoSettingRow label="Name" htmlFor="name"><Input id="name" /></DemoSettingRow></DemoSettingsSection>
 */
export function DemoSettingsSection(handle: Handle<DemoSettingsSection.Props>) {
	return () => {
		let {
			id,
			title,
			description,
			actions,
			save = "explicit",
			heading,
			form,
			saveLabel,
			footer,
			mix,
			children,
		} = handle.props;
		let explicitFooter =
			save === "explicit" ? (
				<SettingsSection.Footer>
					<SettingsSection.Save>{saveLabel}</SettingsSection.Save>
					{footer}
				</SettingsSection.Footer>
			) : null;

		return (
			<SettingsSection id={id} save={save} heading={heading} mix={mix}>
				<SettingsSection.Header>
					<SettingsSection.Title>{title}</SettingsSection.Title>
					{actions ? <SettingsSection.Actions>{actions}</SettingsSection.Actions> : null}
					{description ? (
						<SettingsSection.Description>{description}</SettingsSection.Description>
					) : null}
				</SettingsSection.Header>
				{form ? (
					<SettingsSection.Form action={form.action} method={form.method}>
						{form.fields}
						{children}
						{explicitFooter}
						{save === "instant" ? <SettingsSection.Save>{saveLabel}</SettingsSection.Save> : null}
					</SettingsSection.Form>
				) : (
					<SettingsSection.Card>
						{children}
						{explicitFooter}
					</SettingsSection.Card>
				)}
			</SettingsSection>
		);
	};
}

/** Props for {@link DemoSettingRow}. */
export namespace DemoSettingRow {
	export interface Props {
		label: RemixNode;
		/** Help under the label, in a sentence. */
		description?: RemixNode;
		/** The control's `id`, which turns the label into a `<label for>`. */
		htmlFor?: string;
		/** The label's `id`, for a control named through `aria-labelledby`. */
		labelId?: string;
		/** The help's `id`, for a control's `aria-describedby`. */
		descriptionId?: string;
		/** @default "split" */
		layout?: SettingsSection.RowLayout;
		children?: RemixNode;
	}
}

/**
 * One setting: its label and help beside or above its control.
 *
 * @example
 * <DemoSettingRow label="Tagline" description="One sentence under the masthead." htmlFor="tagline"><Input id="tagline" /></DemoSettingRow>
 */
export function DemoSettingRow(handle: Handle<DemoSettingRow.Props>) {
	return () => {
		let { label, description, htmlFor, labelId, descriptionId, layout, children } = handle.props;
		return (
			<SettingsSection.Row layout={layout}>
				<SettingsSection.Label for={htmlFor} id={labelId}>
					{label}
				</SettingsSection.Label>
				{description ? (
					<SettingsSection.Help id={descriptionId}>{description}</SettingsSection.Help>
				) : null}
				{children === undefined ? null : (
					<SettingsSection.Control>{children}</SettingsSection.Control>
				)}
			</SettingsSection.Row>
		);
	};
}
