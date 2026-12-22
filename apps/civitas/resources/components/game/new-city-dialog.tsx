/**
 * The new-city screen: a native modal dialog in the HUD's material where the player picks a start
 * and a mode as cards and, behind a disclosure, changes single settings. Its footer stays in view
 * while the body scrolls, so founding is always one click away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { Disclosure, Label, NumberField, Select } from "@sdxc/ui";
import { css, on } from "remix/component";

import type { GameSettings, PresetId, SettingDefinition } from "~/app/services/simulation/settings";

import { PRESETS } from "~/app/services/simulation/settings";

import type { ArtName } from "./art";
import type { Locale } from "./language";
import type { CityStart } from "./new-game";

import { Art, CATEGORY_COLORS } from "./art";
import { DISPLAY_FONT, GameButton, hudSurface } from "./hud";
import {
	PRESET_ORDER,
	START_ORDER,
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

/** What each start's picture shows: bare land, or the kinds of building a working city has. */
const START_PICTURES: Readonly<Record<CityStart, { paint: string; art: ReadonlyArray<ArtName> }>> =
	{
		empty: { paint: "land", art: ["land"] },
		"buenos-aires": { paint: "city", art: ["house", "shop", "factory", "park"] },
	};

/** Each mode's tile: who is in charge, a quiet park, or free building. */
const PRESET_PICTURES: Readonly<Record<PresetId, { paint: string; art: ArtName }>> = {
	realistic: { paint: "policies", art: "policies" },
	relaxed: { paint: "land", art: "park" },
	sandbox: { paint: "zones", art: "zones" },
};

/**
 * The dialog with the id `id`, opened by any `command="show-modal"` button naming it. Picking a
 * mode resets the advanced fields to it; the footer says which rules will be used.
 */
export function NewCityDialog(handle: Handle<{ id: string; locale: Locale; replacing: boolean }>) {
	let draft: GameSettings = PRESETS.realistic;
	let generation = 0;

	/** Follows the form as the player edits it, resetting the fields when the mode changes. */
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
			<dialog
				id={id}
				aria-labelledby={`${id}-title`}
				mix={[
					hudSurface(),
					css({
						inlineSize: "min(48rem, calc(100% - 2rem))",
						maxBlockSize: "calc(100% - 2rem)",
						padding: "0",
						borderRadius: "18px",
						color: "var(--hud-ink)",
						overflow: "hidden",
						"&[open]": { display: "flex", flexDirection: "column" },
						"&::backdrop": { background: "rgba(10, 12, 20, 0.45)" },
					}),
				]}
			>
				<form
					method="dialog"
					mix={[
						css({ display: "flex", flexDirection: "column", flex: "1", minBlockSize: "0" }),
						on("change", (event) => follow(event)),
					]}
				>
					<header mix={css({ padding: "1rem 1.25rem 0.75rem" })}>
						<h2
							id={`${id}-title`}
							mix={css({ margin: "0", fontFamily: DISPLAY_FONT, fontSize: "1.375rem" })}
						>
							{t("newCity.title")}
						</h2>
						<p
							mix={css({ margin: "0.25rem 0 0", color: "var(--hud-muted)", fontSize: "0.875rem" })}
						>
							{t("newCity.description")}
						</p>
					</header>
					<div
						data-new-city-body
						mix={css({
							flex: "1",
							minBlockSize: "0",
							overflowY: "auto",
							display: "grid",
							alignContent: "start",
							gap: "1.25rem",
							padding: "0.25rem 1.25rem 1.25rem",
						})}
					>
						<CardGroup label={t("newCity.startGroup")} min="16rem">
							{START_ORDER.map((start) => (
								<StartCard key={start} start={start} locale={locale} />
							))}
						</CardGroup>
						<CardGroup label={t("newCity.rulesGroup")} min="12.5rem">
							{PRESET_ORDER.map((preset) => (
								<PresetCard
									key={preset}
									preset={preset}
									checked={preset === draft.preset}
									locale={locale}
								/>
							))}
						</CardGroup>
						<Disclosure>
							<Disclosure.Trigger>{t("newCity.advanced")}</Disclosure.Trigger>
							<Disclosure.Panel>
								<div key={generation} mix={css({ display: "grid", gap: "0.5rem" })}>
									{settingGroups().map(({ group, settings }) => {
										let edited = settings.filter((setting) =>
											modifiedKeys(draft).includes(setting.key),
										).length;
										return (
											<details key={group} data-setting-group={group}>
												<summary
													mix={css({
														cursor: "pointer",
														fontWeight: "700",
														paddingBlock: "0.25rem",
													})}
												>
													{groupName(locale, group)}
													{edited === 0 ? null : (
														<span
															mix={css({
																marginInlineStart: "0.5rem",
																fontWeight: "400",
																color: "var(--hud-muted)",
															})}
														>
															{t("newCity.groupChanged", { count: edited })}
														</span>
													)}
												</summary>
												<fieldset
													aria-label={groupName(locale, group)}
													mix={css({
														display: "grid",
														gap: "0.5rem",
														border: "0",
														padding: "0.5rem 0 0",
														margin: "0",
													})}
												>
													{settings.map((setting) => (
														<SettingField
															key={setting.key}
															setting={setting}
															settings={draft}
															locale={locale}
														/>
													))}
												</fieldset>
											</details>
										);
									})}
								</div>
							</Disclosure.Panel>
						</Disclosure>
					</div>
					<footer
						data-new-city-footer
						mix={css({
							display: "grid",
							gap: "0.625rem",
							padding: "0.75rem 1.25rem 1rem",
							borderBlockStart: "1px solid var(--hud-edge)",
							background: "var(--hud-well)",
						})}
					>
						{replacing ? (
							<p
								role="note"
								mix={css({
									margin: "0",
									padding: "0.5rem 0.75rem",
									borderInlineStart: "4px solid #f59f00",
									borderRadius: "8px",
									background: "rgba(245, 159, 0, 0.14)",
									fontSize: "0.8125rem",
								})}
							>
								{t("newCity.replacing")}
							</p>
						) : null}
						<div
							mix={css({
								display: "flex",
								flexWrap: "wrap",
								alignItems: "center",
								justifyContent: "flex-end",
								gap: "0.75rem",
							})}
						>
							<p
								role="status"
								mix={css({
									margin: "0",
									marginInlineEnd: "auto",
									fontSize: "0.8125rem",
									color: "var(--hud-muted)",
								})}
							>
								{changed === 0
									? t("newCity.rules", { rules: rulesLabel(locale, draft) })
									: t("newCity.rulesChanged", { rules: rulesLabel(locale, draft), count: changed })}
							</p>
							<button
								type="button"
								commandfor={id}
								command="close"
								mix={css({
									minBlockSize: "2.25rem",
									border: "0",
									borderRadius: "10px",
									padding: "0.375rem 0.875rem",
									fontFamily: DISPLAY_FONT,
									fontWeight: "800",
									color: "var(--hud-ink)",
									background: "var(--hud-well)",
									cursor: "pointer",
									"&:focus-visible": {
										outline: "3px solid var(--hud-accent)",
										outlineOffset: "2px",
									},
								})}
							>
								{t("newCity.cancel")}
							</button>
							<GameButton tone={replacing ? "danger" : "primary"} value="start">
								{replacing ? t("newCity.replace") : t("newCity.found")}
							</GameButton>
						</div>
					</footer>
				</form>
			</dialog>
		);
	};
}

/** A titled row of picture cards, each wrapping one radio of the group. */
function CardGroup(handle: Handle<{ label: string; min: string; children: RemixNode }>) {
	return () => (
		<fieldset
			mix={css({
				display: "grid",
				gridTemplateColumns: `repeat(auto-fit, minmax(min(${handle.props.min}, 100%), 1fr))`,
				gap: "0.625rem",
				border: "0",
				padding: "0",
				margin: "0",
			})}
		>
			<legend
				mix={css({
					padding: "0",
					marginBlockEnd: "0.5rem",
					fontSize: "0.75rem",
					fontWeight: "900",
					textTransform: "uppercase",
					color: "var(--hud-muted)",
				})}
			>
				{handle.props.label}
			</legend>
			{handle.props.children}
		</fieldset>
	);
}

/**
 * A card around a native radio: the whole card picks it, and the radio keeps arrow-key movement
 * and the form's value. A picked card wears the HUD's accent.
 */
function choiceCard() {
	return css({
		position: "relative",
		display: "grid",
		alignContent: "start",
		borderRadius: "14px",
		border: "2px solid var(--hud-edge)",
		background: "var(--hud-panel-flat)",
		overflow: "hidden",
		cursor: "pointer",
		transition: "border-color 120ms, box-shadow 120ms",
		"&:hover": { borderColor: "color-mix(in oklch, var(--hud-accent) 50%, var(--hud-edge))" },
		"&:has(:checked)": {
			borderColor: "var(--hud-accent)",
			boxShadow: "0 0 0 3px color-mix(in oklch, var(--hud-accent) 30%, transparent)",
		},
		"&:has(:focus-visible)": { outline: "3px solid var(--hud-accent)", outlineOffset: "3px" },
		"@media (prefers-reduced-motion: reduce)": { transition: "none" },
	});
}

/** The radio inside a card, laid over all of it so a click anywhere lands on it. */
function hiddenRadio() {
	return css({ position: "absolute", opacity: "0", inset: "0", margin: "0", cursor: "pointer" });
}

/** A start drawn as a picture over its name and a two-line pitch. */
function StartCard(handle: Handle<{ start: CityStart; locale: Locale }>) {
	return () => {
		let { start, locale } = handle.props;
		let picture = START_PICTURES[start];
		let color = CATEGORY_COLORS[picture.paint] ?? { base: "#666", deep: "#333" };
		let size = picture.art.length === 1 ? 88 : 56;
		return (
			<label data-start={start} mix={choiceCard()}>
				<input
					type="radio"
					name="start"
					value={start}
					defaultChecked={start === "empty"}
					mix={hiddenRadio()}
				/>
				<span
					aria-hidden="true"
					mix={css({
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						gap: "0.25rem",
						blockSize: "7.5rem",
						background: `radial-gradient(120% 90% at 50% 100%, ${color.deep}, transparent 70%), linear-gradient(180deg, color-mix(in oklch, ${color.base} 80%, white), ${color.base})`,
					})}
				>
					{picture.art.map((name) => (
						<span key={name} mix={css({ filter: "drop-shadow(0 4px 0 rgba(0, 0, 0, 0.18))" })}>
							<Art name={name} size={size} />
						</span>
					))}
				</span>
				<span mix={css({ display: "grid", gap: "0.25rem", padding: "0.75rem 0.875rem 0.875rem" })}>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "1rem" })}>
						{locale.t(`newCity.starts.${start}.name`)}
					</strong>
					<span mix={css({ display: "grid", fontSize: "0.8125rem", color: "var(--hud-muted)" })}>
						<span>{locale.t(`newCity.starts.${start}.pitch`)}</span>
						<span>{locale.t(`newCity.starts.${start}.detail`)}</span>
					</span>
				</span>
			</label>
		);
	};
}

/** A mode drawn as a tile beside its name and what it changes. */
function PresetCard(handle: Handle<{ preset: PresetId; checked: boolean; locale: Locale }>) {
	return () => {
		let { preset, checked, locale } = handle.props;
		let picture = PRESET_PICTURES[preset];
		let color = CATEGORY_COLORS[picture.paint] ?? { base: "#666", deep: "#333" };
		return (
			<label
				data-preset={preset}
				mix={[choiceCard(), css({ gap: "0.5rem", padding: "0.75rem 0.875rem 0.875rem" })]}
			>
				<input
					type="radio"
					name="preset"
					value={preset}
					defaultChecked={checked}
					mix={hiddenRadio()}
				/>
				<span mix={css({ display: "flex", alignItems: "center", gap: "0.625rem" })}>
					<span
						aria-hidden="true"
						mix={css({
							display: "grid",
							placeItems: "center",
							inlineSize: "2.75rem",
							blockSize: "2.75rem",
							flex: "none",
							borderRadius: "12px",
							background: `linear-gradient(180deg, ${color.base}, ${color.deep})`,
							boxShadow: `0 3px 0 ${color.deep}`,
						})}
					>
						<Art name={picture.art} size={30} />
					</span>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "1rem" })}>
						{locale.t(`presets.${preset}.name`)}
					</strong>
				</span>
				<span mix={css({ fontSize: "0.8125rem", color: "var(--hud-muted)" })}>
					{locale.t(`presets.${preset}.description`)}
				</span>
			</label>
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
						<NumberField.Group mix={css({ inlineSize: "8rem", background: "var(--hud-well)" })}>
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
