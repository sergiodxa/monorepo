/**
 * The theme section of the status page edit screen: a switch for rendering the public page
 * through the theme, a source editor for its layout and partials, and the problems a refused
 * save found, each pointing at the template, line and column to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, fontSize } from "@sdxc/u/typography";
import { Alert, Button, Description, Disclosure, Input, Label, Switch, TextArea } from "@sdxc/ui";
import { fieldStackLayout } from "@sdxc/ui/styles";
import { getContext } from "remix/middleware/async-context";

import type { ThemeProblem } from "~/app/services/status-page-theme";
import type { SelectStatusPage } from "~/database/schema";

import { themeReference } from "~/app/services/status-page-theme-reference";
import SettingsSection, {
	SETTINGS_FIELD_GAP,
	SETTINGS_SWITCH_GAP,
} from "~/resources/components/settings-section";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import routes from "~/routes/web";

/** A theme save the action refused: what was posted and why. */
export interface ThemeSubmission {
	enabled: boolean;
	layout: string;
	/** Every editor row as posted, blank and repeated ones included. */
	partials: Array<{ name: string; source: string }>;
	problems: ThemeProblem[];
}

export namespace ThemeSection {
	export interface Props {
		page: SelectStatusPage;
		submission?: ThemeSubmission;
	}
}

/**
 * Renders the theme form. A page with no saved theme starts from the default theme, so
 * turning the switch on and saving publishes the built-in design as editable Liquid.
 */
export default function ThemeSection(handle: Handle<ThemeSection.Props>) {
	return () => {
		let ctx = getContext();
		let { t } = ctx.intl;
		let { page, submission } = handle.props;
		let reference = themeReference(t);
		let saved = page.theme_source ?? DEFAULT_THEME_SOURCE;
		let layout = submission?.layout ?? saved.layout;
		let enabled = submission?.enabled ?? Boolean(page.theme_enabled);
		let rows =
			submission?.partials ??
			Object.entries(saved.partials).map(([name, source]) => ({ name, source }));
		let partials = [
			...rows.filter((row) => row.name || row.source.trim()),
			{ name: "", source: "" },
		];

		return (
			<form
				method="post"
				action={routes.actions.statusPage.updateTheme.href({ team: ctx.team.slug })}
			>
				<input type="hidden" name="status_page_id" value={page.id} />
				<SettingsSection
					id="theme"
					title={t("page.editStatusPage.theme.title")}
					description={t("page.editStatusPage.theme.description")}
				>
					<SettingsSection.Card>
						<SettingsSection.Body>
							{submission && submission.problems.length > 0 && (
								<Alert id="status-page-theme-problems" color="danger">
									<Alert.Content>
										<Alert.Title>{t("page.editStatusPage.theme.issues.summary")}</Alert.Title>
										<Alert.Description>
											<ul mix={[m(0)]}>
												{submission.problems.map((problem, index) => (
													<li key={index}>
														<ProblemLine problem={problem} />
													</li>
												))}
											</ul>
										</Alert.Description>
									</Alert.Content>
								</Alert>
							)}

							<div mix={[vstack({ gap: SETTINGS_SWITCH_GAP })]}>
								<Switch name="theme_enabled" value="true" defaultChecked={enabled}>
									{t("page.editStatusPage.theme.enabled.label")}
								</Switch>
								<Description>{t("page.editStatusPage.theme.enabled.description")}</Description>
							</div>

							<div mix={[fieldStackLayout()]}>
								<Label htmlFor="status-page-theme-layout">
									{t("page.editStatusPage.theme.layout.label")}
								</Label>
								<TextArea
									id="status-page-theme-layout"
									name="layout"
									rows={24}
									spellcheck={false}
									mix={[font("mono"), fontSize("sm")]}
									defaultValue={layout}
								/>
								<Description>{t("page.editStatusPage.theme.layout.description")}</Description>
							</div>

							<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
								<div mix={[fieldStackLayout()]}>
									<Label>{t("page.editStatusPage.theme.partials.title")}</Label>
									<Description>{t("page.editStatusPage.theme.partials.description")}</Description>
								</div>
								{partials.map(({ name, source: text }, index) => (
									<div key={`${index}-${name}`} mix={[vstack({ gap: "8px" })]}>
										<div mix={[fieldStackLayout()]}>
											<Label htmlFor={`status-page-theme-partial-name-${index}`}>
												{name
													? t("page.editStatusPage.theme.partial.name")
													: t("page.editStatusPage.theme.partial.newName")}
											</Label>
											<Input
												id={`status-page-theme-partial-name-${index}`}
												name="partial_name"
												defaultValue={name}
												mix={[font("mono")]}
											/>
										</div>
										<div mix={[fieldStackLayout()]}>
											<Label htmlFor={`status-page-theme-partial-source-${index}`}>
												{name
													? t("page.editStatusPage.theme.partial.source")
													: t("page.editStatusPage.theme.partial.newSource")}
											</Label>
											<TextArea
												id={`status-page-theme-partial-source-${index}`}
												name="partial_source"
												rows={name ? 12 : 4}
												spellcheck={false}
												mix={[font("mono"), fontSize("sm")]}
												defaultValue={text}
											/>
										</div>
									</div>
								))}
							</div>

							<Disclosure>
								<Disclosure.Trigger>
									{t("page.editStatusPage.theme.reference.title")}
								</Disclosure.Trigger>
								<Disclosure.Panel>
									<div mix={[vstack({ gap: "8px" })]}>
										<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
											{t("page.editStatusPage.theme.reference.variables")}
										</p>
										<ul mix={[m(0), fontSize("sm")]}>
											{reference.variables.map((variable) => (
												<li key={variable.name}>
													<code>{variable.name}</code>: {variable.description}
													{variable.fields.length > 0 && (
														<>
															{" "}
															(
															{t("page.editStatusPage.theme.reference.fields", {
																fields: variable.fields.map((field) => field.name).join(", "),
															})}
															)
														</>
													)}
												</li>
											))}
										</ul>
										<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
											{t("page.editStatusPage.theme.reference.elements")}
										</p>
										<ul mix={[m(0), fontSize("sm")]}>
											{reference.components.map((component) => (
												<li key={component.name}>
													<code>{`<${component.name}>`}</code>: {component.description} (
													{t("page.editStatusPage.theme.reference.attributes", {
														attributes: component.attributes
															.map((attribute) => attribute.name)
															.join(", "),
													})}
													)
												</li>
											))}
										</ul>
									</div>
								</Disclosure.Panel>
							</Disclosure>
						</SettingsSection.Body>
						<SettingsSection.Footer>
							<Button type="submit">{t("page.editStatusPage.theme.save")}</Button>
						</SettingsSection.Footer>
					</SettingsSection.Card>
				</SettingsSection>
			</form>
		);
	};
}

namespace ProblemLine {
	export interface Props {
		problem: ThemeProblem;
	}
}

/** One problem, prefixed by the template and position it concerns when it has them. */
function ProblemLine(handle: Handle<ProblemLine.Props>) {
	return () => {
		let { t } = getContext().intl;
		let { template, message, line, column } = handle.props.problem;
		if (template !== null && line !== null && column !== null) {
			return (
				<span>{t("page.editStatusPage.theme.issues.at", { template, line, column, message })}</span>
			);
		}
		if (template !== null) {
			return <span>{t("page.editStatusPage.theme.issues.inTemplate", { template, message })}</span>;
		}
		return <span>{message}</span>;
	};
}
