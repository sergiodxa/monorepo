/**
 * What the player can set, and the list of controls, opened from the title and from a paused game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { FullScreenWay } from "~/app/services/play/full-screen";
import type { Device } from "~/app/services/play/input";
import type { Language } from "~/app/services/play/language";
import type { Options } from "~/app/services/play/options";

import { LANGUAGE_NAMES, LANGUAGES } from "~/app/services/play/language";
import { LOUDEST } from "~/app/services/play/options";
import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { ACTIONS, Button, isOnDevice } from "./hint";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How wide the names of the options are, so their values start in one column. */
const NAME_WIDTH = 56;

/** The columns of the list of controls, by how wide the buttons of each device are. */
const COLUMNS = {
	keyboard: `${px(58)} 1fr ${px(42)} 1fr`,
	gamepad: `${px(44)} 1.3fr ${px(26)} 1fr`,
	touch: `${px(26)} 1fr ${px(26)} 1.35fr`,
} as const satisfies Record<Device, string>;

/** How wide the panel is, by the columns of its list of controls. */
const WIDTHS = { keyboard: 360, gamepad: 400, touch: 290 } as const satisfies Record<
	Device,
	number
>;

/** The space between the rows of the list of controls, by how tall the buttons of each device are. */
const ROW_GAPS = { keyboard: 0, gamepad: 2, touch: 10 } as const satisfies Record<Device, number>;

/** The columns of a phone held sideways: the options with the way out under them, and the controls. */
const SIDEWAYS_COLUMNS = `${px(190)} minmax(0, 1fr)`;

/** The size of a step of the volume, with the gap after it. */
const STEP = { width: 7, gap: 2, height: 10 } as const;

namespace Volume {
	export interface Props {
		label: string;
		/** The option it changes. */
		name: "volume" | "music";
		value: number;
		/** Whether the menu opens on it. */
		isFirst?: boolean;
	}
}

/**
 * Takes the volume to the step under a finger, wherever it lands, and lets it slide from there. The
 * browser's own slider only moves by its handle, which is out of sight here.
 */
function slide(event: Event): void {
	let { currentTarget: slider } = event;
	let touch = event instanceof TouchEvent ? event.changedTouches[0] : undefined;
	if (!(slider instanceof HTMLInputElement) || touch === undefined) return;
	if (event.cancelable) event.preventDefault();
	let { left, width } = slider.getBoundingClientRect();
	let steps = width / (LOUDEST + STEP.width / (STEP.width + STEP.gap) + 0.5);
	let value = Math.min(LOUDEST, Math.max(0, Math.ceil((touch.clientX - left) / steps - 0.8)));
	if (slider.value === String(value)) return;
	slider.value = String(value);
	slider.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * A volume as ten steps that light up. A native slider lies over them, unseen, so the arrows, the
 * mouse and a screen reader all move the same control.
 */
function Volume(handle: Handle<Volume.Props>) {
	return () => {
		let { isFirst = false, label, name, value } = handle.props;
		return (
			<label
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					boxSizing: "border-box",
					marginInline: px(-4),
					padding: `${px(2)} ${px(4)}`,
					color: INK.quiet,
					cursor: "pointer",
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span mix={css({ inlineSize: px(NAME_WIDTH) })}>{label}</span>
				<span mix={css({ position: "relative", display: "flex", gap: px(STEP.gap) })}>
					{Array.from({ length: LOUDEST }, (_, step) => (
						<span
							key={step}
							style={{
								background: step < value ? INK.gold : INK.well,
								boxShadow:
									step < value
										? `inset 0 ${px(1)} 0 #fff4b8, inset 0 ${px(-2)} 0 #c08838`
										: `inset 0 ${px(1)} 0 ${INK.seam}`,
							}}
							mix={css({
								inlineSize: px(STEP.width),
								blockSize: px(STEP.height),
								marginBlockStart: px(1),
								outline: `${px(1)} solid ${INK.seam}`,
							})}
						/>
					))}
					<input
						type="range"
						name={name}
						min={0}
						max={LOUDEST}
						step={1}
						value={value}
						autofocus={isFirst}
						mix={[
							css({
								position: "absolute",
								insetBlock: "min(0px, (100% - var(--finger, 0px)) / 2)",
								insetInlineStart: px(-STEP.width),
								inlineSize: `calc(100% + ${px(STEP.width * 1.5)})`,
								blockSize: "max(100%, var(--finger, 0px))",
								margin: "0",
								opacity: "0",
								cursor: "pointer",
								touchAction: "none",
							}),
							on("touchstart", (event) => slide(event)),
							on("touchmove", (event) => slide(event)),
						]}
					/>
				</span>
				<span aria-hidden="true" mix={css({ marginInlineStart: px(9), color: "#ffffff" })}>
					{value}
				</span>
			</label>
		);
	};
}

/** One of the choices of a row. */
interface RowChoice {
	value: string;
	text: string;
	/** The language of its text, when it is another than the page's. */
	lang?: Language;
}

namespace ChoiceRow {
	export interface Props {
		label: string;
		/** The option it changes. */
		name: "language" | "vibration";
		/** The choice in use. */
		value: string;
		choices: ReadonlyArray<RowChoice>;
	}
}

/** A few choices side by side, with the one in use lit. Left and right move between them. */
function ChoiceRow(handle: Handle<ChoiceRow.Props>) {
	return () => {
		let { choices, label, name, value } = handle.props;
		return (
			<fieldset
				aria-label={label}
				mix={css({
					display: "flex",
					alignItems: "center",
					minInlineSize: "0",
					margin: `0 ${px(-4)}`,
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					color: INK.quiet,
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span aria-hidden="true" mix={css({ inlineSize: px(NAME_WIDTH) })}>
					{label}
				</span>
				<span mix={css({ display: "flex", gap: px(4) })}>
					{choices.map((choice) => (
						<label
							key={choice.value}
							lang={choice.lang}
							mix={css({
								position: "relative",
								alignContent: "center",
								minBlockSize: "var(--finger, 0px)",
								paddingInline: px(4),
								background: INK.well,
								outline: `${px(1)} solid ${INK.seam}`,
								cursor: "pointer",
								"&:has(:checked)": { color: INK.gold, outlineColor: INK.gold },
							})}
						>
							<input
								type="radio"
								name={name}
								value={choice.value}
								checked={choice.value === value}
								mix={css({
									position: "absolute",
									inset: "0",
									inlineSize: "100%",
									blockSize: "100%",
									margin: "0",
									opacity: "0",
									cursor: "pointer",
								})}
							/>
							{choice.text}
						</label>
					))}
				</span>
			</fieldset>
		);
	};
}

namespace OptionsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		device: Device;
		options: Options;
		/** The language in use, which the options only hold once the player picks one. */
		language: Language;
		/** Whether the gamepad shakes, or null while none that can is connected. */
		vibration: boolean | null;
		/** How this device gets the whole screen, or null to offer nothing. */
		fullScreenWay: FullScreenWay;
		/** Whether the game has the whole screen now. */
		isFullScreen: boolean;
		/** Whether the browser just refused it. */
		isRefused: boolean;
		/** Whether games can go to files and come from them, which they do from the title. */
		hasFiles?: boolean;
		/** The dialog that explains how to install the game. */
		installId: string;
	}
}

/** Shows the options. The page listens to their bubbling `input` and `change` events. */
export function OptionsMenu(handle: Handle<OptionsMenu.Props>) {
	return () => {
		let { device, fullScreenWay, id, installId, isFullScreen, isRefused, options, t } =
			handle.props;
		let { hasFiles = false, language, vibration } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						style={{ "--width": atMost(WIDTHS[device]) }}
						mix={css({
							inlineSize: "var(--width)",
							[SIDEWAYS]: {
								display: "grid",
								gridTemplate: `"options controls" 1fr "leave controls" auto / ${SIDEWAYS_COLUMNS}`,
								columnGap: px(14),
								inlineSize: atMost(400),
							},
						})}
					>
						<div mix={css({ gridArea: "options" })}>
							<Heading id={`${id}-title`}>{t("options.title")}</Heading>
							<div mix={css({ marginBlock: `${px(3)} ${px(5)}` })}>
								<Volume name="volume" label={t("options.volume")} value={options.volume} isFirst />
								<Volume name="music" label={t("options.music")} value={options.music} />
								{vibration === null ? null : (
									<ChoiceRow
										name="vibration"
										label={t("options.vibration")}
										value={vibration ? "on" : "off"}
										choices={[
											{ value: "on", text: t("options.on") },
											{ value: "off", text: t("options.off") },
										]}
									/>
								)}
								<ChoiceRow
									name="language"
									label={t("options.language")}
									value={language}
									choices={LANGUAGES.map((lang) => ({
										value: lang,
										text: LANGUAGE_NAMES[lang],
										lang,
									}))}
								/>
								<div
									data-grid
									mix={css({
										marginInline: px(-4),
										"--columns": "repeat(3, max-content)",
										[NARROW]: { "--columns": "auto" },
										[SIDEWAYS]: {
											"--columns": "1fr 1fr",
											"& button:first-child:nth-last-child(odd)": { gridColumn: "1 / -1" },
										},
									})}
								>
									<Menu>
										{fullScreenWay === "install" ? (
											<Choice opens={installId}>{t("options.fullScreen")}</Choice>
										) : null}
										{fullScreenWay === "switch" ? (
											<Choice intent="full-screen">
												{t(isFullScreen ? "options.leaveFullScreen" : "options.fullScreen")}
											</Choice>
										) : null}
										{hasFiles ? <Choice intent="game-files">{t("games.files")}</Choice> : null}
									</Menu>
								</div>
								{isRefused ? (
									<p role="status" mix={css({ margin: `${px(3)} 0 0`, color: INK.gold })}>
										{t("options.fullScreenRefused")}
									</p>
								) : null}
							</div>
						</div>
						<div mix={css({ gridArea: "controls" })}>
							<Heading>{t("controls.title")}</Heading>
							<dl
								style={{ "--columns": COLUMNS[device], "--gap": px(ROW_GAPS[device]) }}
								mix={css({
									display: "grid",
									gridTemplateColumns: "var(--columns)",
									rowGap: "var(--gap)",
									margin: `${px(2)} 0 ${px(3)}`,
									[NARROW]: { gridTemplateColumns: `${px(44)} 1fr`, rowGap: px(3) },
									[SIDEWAYS]: {
										gridTemplateColumns: "max-content 1fr",
										columnGap: px(8),
										rowGap: px(2),
										marginBlockEnd: "0",
									},
								})}
							>
								{ACTIONS.filter((action) => isOnDevice(action, device)).map((action) => (
									<div key={action} mix={css({ display: "contents" })}>
										<dt mix={css({ display: "flex", blockSize: px(13) })}>
											<Button
												action={action}
												device={device}
												stick={t(action === "aim" ? "magic.controls.stick" : "controls.stick")}
											/>
										</dt>
										<dd mix={css({ margin: "0", color: INK.quiet })}>
											{action === "spells" || action === "aim"
												? t(`magic.controls.${action}`)
												: t(`controls.${action}`)}
										</dd>
									</div>
								))}
							</dl>
						</div>
						<div mix={css({ gridArea: "leave", marginInline: px(-4) })}>
							<Menu>
								<Choice closes={id}>{t("options.back")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
