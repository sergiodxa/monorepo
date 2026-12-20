/**
 * The new-city screen: a native modal dialog where the player picks a preset and, behind a
 * disclosure, changes single settings. It submits as a plain form, so the game reads the
 * choice from the submit event and the browser checks every number's range before it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import {
	Button,
	Callout,
	Dialog,
	Disclosure,
	Label,
	NumberField,
	RadioGroup,
	Select,
} from "@sdxc/ui";
import { css, on } from "remix/component";

import type { GameSettings, PresetId, SettingDefinition } from "~/app/services/simulation/settings";

import { PRESETS } from "~/app/services/simulation/settings";

import type { Locale } from "./language";

import {
	PRESET_ORDER,
	fieldScale,
	fieldUnit,
	groupName,
	modifiedKeys,
	optionLabel,
	readSettings,
	rulesLabel,
	settingGroups,
	settingLabel,
} from "./new-game";

/**
 * The dialog with the id `id`, opened by any `command="show-modal"` button naming it. Picking a
 * preset resets the advanced fields to it; the line above the buttons says what will be used.
 */
export function NewCityDialog(handle: Handle<{ id: string; locale: Locale; replacing: boolean }>) {
	let draft: GameSettings = PRESETS.realistic;
	let generation = 0;

	/** Follows the form as the player edits it, resetting the fields when the preset changes. */
	function follow(event: Event) {
		let form = event.currentTarget as HTMLFormElement;
		let target = event.target as HTMLInputElement;
		if (target.name === "preset") {
			draft = PRESETS[target.value as PresetId];
			generation++;
			return void handle.update();
		}
		let result = readSettings(new FormData(form));
		if (result.status === "success") draft = result.data;
		void handle.update();
	}

	return () => {
		let { id, locale, replacing } = handle.props;
		let { t } = locale;
		let changed = modifiedKeys(draft).length;
		return (
			<Dialog id={id} aria-labelledby={`${id}-title`}>
				<form
					method="dialog"
					mix={[css({ display: "grid", gap: "1rem" }), on("change", (event) => follow(event))]}
				>
					<Dialog.Header>
						<Dialog.Title id={`${id}-title`}>{t("newCity.title")}</Dialog.Title>
						<Dialog.Description>{t("newCity.description")}</Dialog.Description>
					</Dialog.Header>
					<RadioGroup name="preset" aria-label={t("newCity.rulesGroup")}>
						{PRESET_ORDER.map((preset) => (
							<RadioGroup.Radio
								key={preset}
								value={preset}
								defaultChecked={preset === draft.preset}
							>
								<span mix={css({ display: "grid", gap: "0.125rem" })}>
									<strong>{t(`presets.${preset}.name`)}</strong>
									<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
										{t(`presets.${preset}.description`)}
									</span>
								</span>
							</RadioGroup.Radio>
						))}
					</RadioGroup>
					<Disclosure>
						<Disclosure.Trigger>{t("newCity.advanced")}</Disclosure.Trigger>
						<Disclosure.Panel>
							<div key={generation} mix={css({ display: "grid", gap: "1rem" })}>
								{settingGroups().map(({ group, settings }) => (
									<fieldset
										key={group}
										mix={css({
											display: "grid",
											gap: "0.5rem",
											border: "0",
											padding: "0",
											margin: "0",
										})}
									>
										<legend mix={css({ fontWeight: "600", marginBlockEnd: "0.25rem" })}>
											{groupName(locale, group)}
										</legend>
										{settings.map((setting) => (
											<SettingField
												key={setting.key}
												setting={setting}
												settings={draft}
												locale={locale}
											/>
										))}
									</fieldset>
								))}
							</div>
						</Disclosure.Panel>
					</Disclosure>
					<p role="status" mix={css({ margin: "0", fontSize: "0.875rem" })}>
						{changed === 0
							? t("newCity.rules", { rules: rulesLabel(locale, draft) })
							: t("newCity.rulesChanged", { rules: rulesLabel(locale, draft), count: changed })}
					</p>
					{replacing ? (
						<Callout kind="warning">
							<p mix={css({ margin: "0" })}>{t("newCity.replacing")}</p>
						</Callout>
					) : null}
					<Dialog.Footer>
						<Button type="button" variant="ghost" commandfor={id} command="close">
							{t("newCity.cancel")}
						</Button>
						<Button type="submit" value="start">
							{replacing ? t("newCity.replace") : t("newCity.found")}
						</Button>
					</Dialog.Footer>
				</form>
			</Dialog>
		);
	};
}

/** One setting's field, starting at the value `settings` holds for it. */
function SettingField(
	handle: Handle<{ setting: SettingDefinition; settings: GameSettings; locale: Locale }>,
) {
	return () => {
		let { setting, settings, locale } = handle.props;
		let fieldId = `setting-${setting.key}`;
		let value = settings[setting.key];
		return (
			<div
				mix={css({
					display: "grid",
					gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr)",
					alignItems: "center",
					gap: "0.5rem",
				})}
			>
				<Label htmlFor={fieldId}>{settingLabel(locale, setting.key)}</Label>
				{setting.kind === "choice" ? (
					<Select id={fieldId} name={setting.key}>
						{setting.options.map((option) => (
							<Select.Option key={option} value={option} selected={option === value}>
								{optionLabel(locale, setting.key, option)}
							</Select.Option>
						))}
					</Select>
				) : (
					<span mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}>
						<NumberField.Group mix={css({ inlineSize: "8rem" })}>
							<NumberField.Input
								id={fieldId}
								name={setting.key}
								required
								min={setting.min * fieldScale(setting)}
								max={setting.max * fieldScale(setting)}
								step={setting.step * fieldScale(setting)}
								defaultValue={Number(value) * fieldScale(setting)}
							/>
						</NumberField.Group>
						<span>{fieldUnit(locale, setting)}</span>
					</span>
				)}
			</div>
		);
	};
}
