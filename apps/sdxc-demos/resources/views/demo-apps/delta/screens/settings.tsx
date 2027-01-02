/**
 * The repository's settings: General (its name, description and website, saved explicitly,
 * then the features that switch on as they flip, then the danger zone) and Branches (the
 * protection rule on `main`). Archive and delete answer with Undo and never lose anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArchiveIcon, ShieldIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { font, text } from "@sdxc/u/typography";
import {
	Checkbox,
	Confirm,
	FieldError,
	Group,
	HeadingScope,
	Input,
	Select,
	Switch,
	TextArea,
} from "@sdxc/ui";
import { DangerZone } from "@sdxc/ui/app/danger-zone";
import { SettingsLayout } from "@sdxc/ui/app/settings-layout";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Banner } from "@sdxc/ui/banner";

import type { RepoSettings } from "../prefs";

import { actionHref, repoHref } from "../data";
import { COPY } from "../labels";
import { RepoHeader } from "../shell";

/** Which settings page the address names. */
export type SettingsPage = "index" | "general" | "branches";

/** What a failed General save typed, with why each field was refused, to draw the form again. */
export interface SettingsDraft {
	values: Pick<RepoSettings, "name" | "description" | "website">;
	errors: Partial<Record<"name" | "description" | "website", string>>;
}

/** The repository's full name as the delete confirmation asks for it. */
const FULL_NAME = `${COPY.org}/${COPY.repo}`;

/** The features the switches turn on and off, in the order they list. */
const FEATURES = ["issues", "discussions", "wiki", "projects"] as const;

namespace General {
	export interface Props {
		settings: RepoSettings;
		draft?: SettingsDraft;
	}
}

/**
 * The General page: the name, description and website with their own Save; the features,
 * each a switch that saves as it flips; then archive and delete, last and in red.
 */
function General(handle: Handle<General.Props>) {
	return () => {
		let { draft, settings } = handle.props;
		let copy = COPY.settings.general;
		let values = draft?.values ?? settings;
		let errors = draft?.errors ?? {};
		let described = (field: keyof SettingsDraft["errors"], hint?: string) =>
			[errors[field] ? `delta-settings-${field}-error` : "", hint ?? ""]
				.filter(Boolean)
				.join(" ") || undefined;
		return (
			<>
				{settings.archived ? (
					<Banner color="warning" aria-label={copy.archivedTitle}>
						<Banner.Icon>
							<ArchiveIcon />
						</Banner.Icon>
						<Banner.Message>{copy.archivedHint}</Banner.Message>
					</Banner>
				) : null}
				<SettingsSection save="explicit">
					<SettingsSection.Header>
						<SettingsSection.Title>{copy.section}</SettingsSection.Title>
						<SettingsSection.Description>{copy.sectionHint}</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action={actionHref("delta/settings")}>
						<input type="hidden" name="intent" value="general" />
						<SettingsSection.Row>
							<SettingsSection.Label for="delta-settings-name">{copy.name}</SettingsSection.Label>
							<SettingsSection.Help id="delta-settings-name-hint">
								{copy.nameHint}
							</SettingsSection.Help>
							<SettingsSection.Control>
								<Group>
									<Group.Text id="delta-settings-name-prefix" htmlFor="delta-settings-name">
										<span mix={[font("mono")]}>{`${COPY.org} /`}</span>
									</Group.Text>
									<Input
										id="delta-settings-name"
										name="name"
										defaultValue={values.name}
										required
										maxLength={100}
										spellcheck={false}
										autocomplete="off"
										aria-invalid={errors.name ? "true" : undefined}
										aria-describedby={described(
											"name",
											"delta-settings-name-prefix delta-settings-name-hint",
										)}
										mix={[font("mono")]}
									/>
								</Group>
								{errors.name ? (
									<FieldError id="delta-settings-name-error">{errors.name}</FieldError>
								) : null}
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Row>
							<SettingsSection.Label for="delta-settings-description">
								{copy.description}
							</SettingsSection.Label>
							<SettingsSection.Control>
								<TextArea
									id="delta-settings-description"
									name="description"
									rows={3}
									maxLength={350}
									defaultValue={values.description}
									aria-invalid={errors.description ? "true" : undefined}
									aria-describedby={described("description")}
								/>
								{errors.description ? (
									<FieldError id="delta-settings-description-error">
										{errors.description}
									</FieldError>
								) : null}
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Row>
							<SettingsSection.Label for="delta-settings-website">
								{copy.website}
							</SettingsSection.Label>
							<SettingsSection.Control>
								<Input
									id="delta-settings-website"
									name="website"
									type="url"
									inputmode="url"
									defaultValue={values.website}
									placeholder="https://"
									aria-invalid={errors.website ? "true" : undefined}
									aria-describedby={described("website")}
								/>
								{errors.website ? (
									<FieldError id="delta-settings-website-error">{errors.website}</FieldError>
								) : null}
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>{copy.save}</SettingsSection.Save>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>
				<SettingsSection save="instant">
					<SettingsSection.Header>
						<SettingsSection.Title>{copy.features}</SettingsSection.Title>
						<SettingsSection.Description>{copy.featuresHint}</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action={actionHref("delta/settings")}>
						<input type="hidden" name="intent" value="features" />
						{FEATURES.map((feature) => (
							<SettingsSection.Row layout="inline-switch">
								<SettingsSection.Label id={`delta-feature-${feature}`}>
									{copy.featureNames[feature]}
								</SettingsSection.Label>
								<SettingsSection.Help id={`delta-feature-${feature}-hint`}>
									{copy.featureHints[feature]}
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Switch
										key={`${feature}-${settings[feature]}`}
										name={feature}
										checked={settings[feature]}
										aria-labelledby={`delta-feature-${feature}`}
										aria-describedby={`delta-feature-${feature}-hint`}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
						))}
						<SettingsSection.Save>{copy.saveFeatures}</SettingsSection.Save>
					</SettingsSection.Form>
				</SettingsSection>
				<DangerZone>
					<DangerZone.Title>{copy.danger}</DangerZone.Title>
					<DangerZone.Card>
						{settings.archived ? (
							<DangerZone.Action actionPlacement="end">
								<DangerZone.ActionTitle>{copy.unarchiveTitle}</DangerZone.ActionTitle>
								<DangerZone.ActionDescription>{copy.unarchiveHint}</DangerZone.ActionDescription>
								<DangerZone.Trigger commandfor="delta-settings-unarchive">
									{copy.unarchive}
								</DangerZone.Trigger>
								<Confirm id="delta-settings-unarchive">
									<Confirm.Form action={actionHref("delta/settings/unarchive")}>
										<Confirm.Header>
											<Confirm.Title>{copy.unarchiveConfirmTitle}</Confirm.Title>
											<Confirm.Description>{copy.unarchiveConfirmHint}</Confirm.Description>
										</Confirm.Header>
										<Confirm.Footer>
											<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
											<Confirm.Action>{copy.unarchive}</Confirm.Action>
										</Confirm.Footer>
									</Confirm.Form>
								</Confirm>
							</DangerZone.Action>
						) : (
							<DangerZone.Action actionPlacement="end">
								<DangerZone.ActionTitle>{copy.archiveTitle}</DangerZone.ActionTitle>
								<DangerZone.ActionDescription>{copy.archiveHint}</DangerZone.ActionDescription>
								<DangerZone.Trigger commandfor="delta-settings-archive">
									{copy.archive}
								</DangerZone.Trigger>
								<Confirm id="delta-settings-archive">
									<Confirm.Form action={actionHref("delta/settings/archive")}>
										<Confirm.Header>
											<Confirm.Title>{copy.archiveConfirmTitle}</Confirm.Title>
											<Confirm.Description>{copy.archiveConfirmHint}</Confirm.Description>
										</Confirm.Header>
										<Confirm.Footer>
											<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
											<Confirm.Action>{copy.archive}</Confirm.Action>
										</Confirm.Footer>
									</Confirm.Form>
								</Confirm>
							</DangerZone.Action>
						)}
						<DangerZone.Action>
							<DangerZone.ActionTitle>{copy.deleteTitle}</DangerZone.ActionTitle>
							<DangerZone.ActionDescription>{copy.deleteHint}</DangerZone.ActionDescription>
							<DangerZone.Consequences>
								{copy.deleteConsequences.map((consequence) => (
									<li>{consequence}</li>
								))}
							</DangerZone.Consequences>
							<DangerZone.Trigger commandfor="delta-settings-delete">
								{copy.delete}
							</DangerZone.Trigger>
							<Confirm id="delta-settings-delete">
								<Confirm.Form action={actionHref("delta/settings/delete")}>
									<Confirm.Header>
										<Confirm.Title>{copy.deleteConfirmTitle}</Confirm.Title>
										<Confirm.Description>{copy.deleteConfirmHint}</Confirm.Description>
									</Confirm.Header>
									<Confirm.Phrase value={FULL_NAME} name="confirmation">
										{copy.deleteType(FULL_NAME)}
									</Confirm.Phrase>
									<Confirm.Footer>
										<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
										<Confirm.Action>{copy.deleteConfirm}</Confirm.Action>
									</Confirm.Footer>
								</Confirm.Form>
							</Confirm>
						</DangerZone.Action>
					</DangerZone.Card>
				</DangerZone>
			</>
		);
	};
}

/**
 * The Branches page: the one protection rule, on `main`, as a form with its own Save, since a
 * rule is read as a whole before it applies.
 */
function Branches(handle: Handle<{ settings: RepoSettings }>) {
	return () => {
		let { settings } = handle.props;
		let copy = COPY.settings.branches;
		return (
			<SettingsSection save="explicit">
				<SettingsSection.Header>
					<SettingsSection.Title>
						<span mix={[raw({ display: "inline-flex", alignItems: "center", gap: "0.5rem" })]}>
							<ShieldIcon size={16} aria-hidden="true" mix={[fg("brand")]} />
							{copy.rule}
							<span
								mix={[
									font("mono"),
									text("sm"),
									raw({
										paddingInline: "0.375rem",
										borderRadius: "var(--ui-radius-md)",
										background: "color-mix(in oklch, var(--ui-brand-bg-solid) 12%, transparent)",
									}),
									fg("brand"),
								]}
							>
								main
							</span>
						</span>
					</SettingsSection.Title>
					<SettingsSection.Description>{copy.ruleHint}</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form action={actionHref("delta/settings/branches")}>
					<input type="hidden" name="intent" value="protection" />
					<SettingsSection.Row>
						<SettingsSection.Label for="delta-rule-reviews">{copy.reviews}</SettingsSection.Label>
						<SettingsSection.Help>{copy.reviewsHint}</SettingsSection.Help>
						<SettingsSection.Control>
							<Select key={`reviews-${settings.reviews}`} id="delta-rule-reviews" name="reviews">
								{[0, 1, 2, 3, 4, 5, 6].map((count) => (
									<Select.Option value={String(count)} selected={count === settings.reviews}>
										{copy.reviewCount(count)}
									</Select.Option>
								))}
							</Select>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label>{copy.checks}</SettingsSection.Label>
						<SettingsSection.Help>{copy.checksHint}</SettingsSection.Help>
						<SettingsSection.Control>
							<Checkbox name="checks" checked={settings.checks}>
								<span mix={[text("sm")]}>{copy.checksLabel}</span>
							</Checkbox>
							<ul
								aria-label={copy.requiredChecks}
								mix={[
									raw({
										listStyle: "none",
										margin: "0.25rem 0 0",
										padding: 0,
										display: "flex",
										flexWrap: "wrap",
										gap: "0.375rem",
									}),
								]}
							>
								{copy.checkNames.map((name) => (
									<li
										mix={[
											font("mono"),
											text("xs"),
											fg("neutral.muted"),
											raw({
												padding: "0.125rem 0.5rem",
												border: "1px solid var(--ui-neutral-border)",
												borderRadius: "999px",
											}),
										]}
									>
										{name}
									</li>
								))}
							</ul>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label>{copy.linear}</SettingsSection.Label>
						<SettingsSection.Help>{copy.linearHint}</SettingsSection.Help>
						<SettingsSection.Control>
							<Checkbox name="linear" checked={settings.linear}>
								<span mix={[text("sm")]}>{copy.linearLabel}</span>
							</Checkbox>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>{copy.save}</SettingsSection.Save>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}

namespace SettingsScreen {
	export interface Props {
		page: SettingsPage;
		settings: RepoSettings;
		commits: number;
		draft?: SettingsDraft;
	}
}

/**
 * Renders the repository's settings under its header: the section nav beside the page, which
 * a phone shows as the settings' first page, with a link back from each section.
 */
export function SettingsScreen(handle: Handle<SettingsScreen.Props>) {
	return () => {
		let { commits, draft, page, settings } = handle.props;
		let section = page === "branches" ? "branches" : "general";
		return (
			<>
				<RepoHeader
					title={COPY.settings.title}
					trail={[{ label: COPY.settings.title }]}
					tab="settings"
					commits={commits}
				/>
				<div mix={[raw({ paddingBlockStart: "1.25rem" })]}>
					<SettingsLayout page={page === "index" ? "index" : "section"}>
						<SettingsLayout.Nav aria-label={COPY.settings.nav}>
							<SettingsLayout.Group>
								<SettingsLayout.Item
									href={repoHref("settings/general")}
									current={section === "general"}
								>
									{COPY.settings.general.title}
								</SettingsLayout.Item>
								<SettingsLayout.Item
									href={repoHref("settings/branches")}
									current={section === "branches"}
								>
									{COPY.settings.branches.title}
								</SettingsLayout.Item>
							</SettingsLayout.Group>
						</SettingsLayout.Nav>
						<SettingsLayout.Content>
							<SettingsLayout.Back href={repoHref("settings")}>
								{COPY.settings.title}
							</SettingsLayout.Back>
							<HeadingScope level={2}>
								{section === "general" ? (
									<General settings={settings} draft={draft} />
								) : (
									<Branches settings={settings} />
								)}
							</HeadingScope>
						</SettingsLayout.Content>
					</SettingsLayout>
				</div>
			</>
		);
	};
}
