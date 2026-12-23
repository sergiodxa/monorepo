/**
 * What the player can set, and the list of controls, opened from the title and from a paused game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Device } from "./input";
import type { Language } from "./language";
import type { Options } from "./options";

import { GameDialog } from "./game-dialog";
import { ACTIONS, Button } from "./hint";
import { LANGUAGE_NAMES, LANGUAGES } from "./language";
import { Choice, Menu, Pointer } from "./menu";
import { LOUDEST } from "./options";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How wide the names of the options are, so their values start in one column. */
const NAME_WIDTH = 56;

/** The size of a step of the volume, with the gap after it. */
const STEP = { width: 7, gap: 2, height: 10 } as const;

namespace Volume {
	export interface Props {
		label: string;
		value: number;
	}
}

/**
 * The volume as ten steps that light up. A native slider lies over them, unseen, so the arrows, the
 * mouse and a screen reader all move the same control.
 */
function Volume(handle: Handle<Volume.Props>) {
	return () => {
		let { label, value } = handle.props;
		return (
			<label
				mix={css({
					display: "flex",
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
						name="volume"
						min={0}
						max={LOUDEST}
						step={1}
						value={value}
						autofocus
						mix={css({
							position: "absolute",
							insetBlock: "0",
							insetInlineStart: px(-STEP.width),
							inlineSize: `calc(100% + ${px(STEP.width * 1.5)})`,
							margin: "0",
							opacity: "0",
							cursor: "pointer",
						})}
					/>
				</span>
				<span aria-hidden="true" mix={css({ marginInlineStart: px(9), color: "#ffffff" })}>
					{value}
				</span>
			</label>
		);
	};
}

namespace LanguageRow {
	export interface Props {
		label: string;
		/** The language in use, picked by the player or by the browser. */
		value: Language;
	}
}

/** The languages side by side, each in its own words. Left and right move between them. */
function LanguageRow(handle: Handle<LanguageRow.Props>) {
	return () => {
		let { label, value } = handle.props;
		return (
			<fieldset
				aria-label={label}
				mix={css({
					display: "flex",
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
					{LANGUAGES.map((language) => (
						<label
							key={language}
							lang={language}
							mix={css({
								position: "relative",
								paddingInline: px(4),
								background: INK.well,
								outline: `${px(1)} solid ${INK.seam}`,
								cursor: "pointer",
								"&:has(:checked)": { color: INK.gold, outlineColor: INK.gold },
							})}
						>
							<input
								type="radio"
								name="language"
								value={language}
								checked={language === value}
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
							{LANGUAGE_NAMES[language]}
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
	}
}

/** Shows the options. The page listens to their bubbling `input` and `change` events. */
export function OptionsMenu(handle: Handle<OptionsMenu.Props>) {
	return () => {
		let { device, id, language, options, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: px(222) })}>
						<Heading id={`${id}-title`}>{t("options.title")}</Heading>
						<div mix={css({ marginBlock: `${px(5)} ${px(9)}` })}>
							<Volume label={t("options.volume")} value={options.volume} />
							<LanguageRow label={t("options.language")} value={language} />
						</div>
						<Heading>{t("controls.title")}</Heading>
						<dl
							style={{ gridTemplateColumns: `${px(device === "keyboard" ? 64 : 28)} 1fr` }}
							mix={css({
								display: "grid",
								rowGap: px(1),
								margin: `${px(6)} 0 ${px(8)}`,
							})}
						>
							{ACTIONS.map((action) => (
								<div key={action} mix={css({ display: "contents" })}>
									<dt mix={css({ display: "flex", blockSize: px(13) })}>
										<Button action={action} device={device} stick={t("controls.stick")} />
									</dt>
									<dd mix={css({ margin: "0", color: INK.quiet })}>{t(`controls.${action}`)}</dd>
								</div>
							))}
						</dl>
						<div mix={css({ marginInline: px(-4) })}>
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
