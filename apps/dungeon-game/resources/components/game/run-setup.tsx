/**
 * How a new playthrough is lived: with the Guild's rescue or with only one life, and in which dungeon.
 * What each life means is always in sight, so nobody finds out by falling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { RunChoice } from "~/app/services/play/run";

import { atMost, NARROW } from "~/app/services/play/page";
import { NUMBER_LENGTH } from "~/app/services/play/run";

import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer, POINTER_WIDTH } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The room of the names of the questions, which lines their answers up. */
const LABEL = 58;

namespace Options {
	export interface Props {
		name: string;
		label: string;
		value: string;
		options: ReadonlyArray<{ value: string; name: string }>;
		autofocus?: boolean;
	}
}

/** One question with its answers side by side. Left and right move between them. */
function Options(handle: Handle<Options.Props>) {
	return () => {
		let { autofocus = false, label, name, options, value } = handle.props;
		return (
			<fieldset
				aria-label={label}
				mix={css({
					display: "flex",
					alignItems: "center",
					flexWrap: "wrap",
					minInlineSize: "0",
					margin: "0",
					padding: `${px(1)} ${px(4)}`,
					border: "0",
					color: INK.quiet,
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span
					aria-hidden="true"
					mix={css({ inlineSize: px(LABEL), [NARROW]: { inlineSize: "auto", flex: "1" } })}
				>
					{label}
				</span>
				<div
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: px(3),
						padding: px(1),
						[NARROW]: { inlineSize: "100%", marginInlineStart: px(POINTER_WIDTH) },
					})}
				>
					{options.map((option) => (
						<label
							key={option.value}
							mix={css({
								position: "relative",
								alignContent: "center",
								minBlockSize: "var(--finger, 0px)",
								padding: `${px(1)} ${px(5)} ${px(2)}`,
								background: INK.well,
								color: INK.quiet,
								cursor: "pointer",
								outline: `${px(1)} solid ${INK.seam}`,
								"&:has(:checked)": { color: INK.gold, outlineColor: INK.gold, zIndex: "1" },
							})}
						>
							<input
								type="radio"
								name={name}
								value={option.value}
								checked={option.value === value}
								autofocus={autofocus && option.value === value}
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
							{option.name}
						</label>
					))}
				</div>
			</fieldset>
		);
	};
}

namespace RunSetup {
	export interface Props {
		id: string;
		t: I18n["t"];
		choice: RunChoice;
		/** The dungeon of the playthrough before, or null without one to go back to. */
		last: number | null;
		/** Whether the number is missing and the player already tried to begin. */
		isAsked: boolean;
	}
}

/**
 * Shows the choices. The page listens to its bubbling `change` and `click` events; the number tells of
 * each digit, so the page never renders it as it was before.
 */
export function RunSetup(handle: Handle<RunSetup.Props>) {
	return () => {
		let { choice, id, isAsked, last, t } = handle.props;
		let { dungeon, isHardcore, number, skips } = choice;
		let dungeons = [
			{ value: "any", name: t("world.run.any") },
			...(last === null
				? []
				: [{ value: "last", name: t("world.run.last", { number: `${last}` }) }]),
			{ value: "number", name: t("world.run.number") },
		];
		let note = dungeon === "any" ? null : t("story.hardcore.seedNote");
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-life`} covers>
				<Panel>
					<div mix={css({ inlineSize: atMost(270) })}>
						<Heading id={`${id}-title`}>{t("world.run.title")}</Heading>
						<div mix={css({ display: "grid", gap: px(3), marginBlock: px(4) })}>
							<Options
								name="life"
								label={t("world.run.life")}
								value={isHardcore ? "one" : "normal"}
								options={[
									{ value: "normal", name: t("story.hardcore.normal") },
									{ value: "one", name: t("story.hardcore.hardcore") },
								]}
								autofocus
							/>
							<p
								id={`${id}-life`}
								aria-live="polite"
								mix={css({
									margin: "0",
									minBlockSize: px(24),
									paddingInlineStart: px(POINTER_WIDTH + 4),
									[NARROW]: { minBlockSize: px(36) },
								})}
							>
								{t(isHardcore ? "story.hardcore.hardcoreNote" : "story.hardcore.normalNote")}
							</p>
							{isHardcore ? (
								<label
									mix={css({
										display: "flex",
										alignItems: "center",
										minBlockSize: "var(--finger, 0px)",
										padding: `${px(1)} ${px(4)}`,
										color: INK.quiet,
										cursor: "pointer",
										"&:focus-within": { color: "#ffffff", background: INK.row },
										"&:focus-within [data-pointer]": { visibility: "visible" },
										"&:has(:checked) [data-mark]": { background: INK.gold },
									})}
								>
									<Pointer />
									<input
										type="checkbox"
										name="skip"
										checked={skips}
										mix={css({ position: "absolute", opacity: "0" })}
									/>
									<span
										data-mark
										aria-hidden="true"
										mix={css({
											inlineSize: px(5),
											blockSize: px(5),
											marginInlineEnd: px(6),
											background: INK.well,
											outline: `${px(1)} solid ${INK.quiet}`,
										})}
									/>
									{t("story.hardcore.skip")}
								</label>
							) : null}
							<Options
								name="dungeon"
								label={t("world.run.dungeon")}
								value={dungeon}
								options={dungeons}
							/>
							{dungeon === "number" ? (
								<label
									mix={css({
										display: "flex",
										alignItems: "center",
										paddingInline: `${px(POINTER_WIDTH + 4)} ${px(4)}`,
										color: INK.quiet,
									})}
								>
									<span mix={css({ inlineSize: px(LABEL) })}>{t("world.run.field")}</span>
									<input
										type="text"
										name="number"
										value={number}
										inputmode="numeric"
										autocomplete="off"
										maxLength={NUMBER_LENGTH}
										aria-invalid={isAsked ? "true" : undefined}
										aria-describedby={`${id}-number`}
										mix={[
											css({
												boxSizing: "border-box",
												inlineSize: px(84),
												minBlockSize: "var(--finger, 0px)",
												margin: "0",
												padding: `${px(1)} ${px(4)} ${px(2)}`,
												border: "0",
												borderRadius: "0",
												background: INK.well,
												color: "#ffffff",
												font: "inherit",
												textShadow: "inherit",
												userSelect: "text",
												WebkitUserSelect: "text",
												outline: `${px(1)} solid ${INK.seam}`,
												"&:focus": { outlineColor: "#ffffff" },
											}),
											on("input", (event) => {
												event.currentTarget.dispatchEvent(new Event("change", { bubbles: true }));
											}),
										]}
									/>
								</label>
							) : null}
							<p
								id={`${id}-number`}
								role="status"
								mix={css({
									margin: "0",
									paddingInlineStart: px(POINTER_WIDTH + 4),
									color: INK.quiet,
								})}
							>
								{isAsked ? (
									<span mix={css({ color: "#ffa878" })}>{t("world.run.missing")}</span>
								) : (
									note
								)}
							</p>
						</div>
						<Menu>
							<Choice intent="begin-run">{t("world.run.begin")}</Choice>
							<Choice intent="back">{t("title.cancel")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
