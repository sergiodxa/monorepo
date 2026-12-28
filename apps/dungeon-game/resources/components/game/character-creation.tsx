/**
 * The screen a new playthrough opens with, the only place where the character's looks are chosen: the
 * character, a list of the parts of its look, and beside it the options of the part the pointer is on. A part
 * opens to choose in it, and going back from it drops whatever was only tried on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Look } from "~/app/services/game/look";
import type { Facing } from "~/app/services/game/types";
import type { Device } from "~/app/services/play/input";
import type { LookPart } from "~/app/services/play/look-parts";
import type { StandPictures } from "~/resources/art/artwork";

import { LOOK_PARTS } from "~/app/services/play/look-parts";
import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { MenuHint } from "./hint";
import { LookOptions, optionName, PartSwatch } from "./look-editor";
import { Choice, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { Turntable } from "./turntable";

/** What starts the value of the button of a part. The rest of it is the part. */
export const PART_INTENT = "look-part:";

namespace CharacterCreation {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The look the player keeps, and the one they are trying on, if any. */
		look: Look;
		tried: Look | null;
		pictures: StandPictures;
		/** The part whose options are in sight, and whether the pointer is among them. */
		part: LookPart;
		isOpen: boolean;
		/** The side the player turned the character to, or null while it turns on its own on the list. */
		facing: Facing | null;
		/** Whether there is a look to go back to from a random one. */
		hasPast: boolean;
		/** The device whose buttons the foot shows. */
		device: Device;
	}
}

/** Where each thing goes: the character, the list with what leaves the screen under it, and the options. */
const PLACES = '"title note note" "figure list options" "figure leave options" "hints hints hints"';

/** The same on a phone held upright, with what leaves the screen beside the character. */
const NARROW_PLACES = '"figure title" "figure note" "figure leave" "list list" "hints hints"';

/** The same on a phone held sideways, where the parts go in two columns. */
const SIDEWAYS_PLACES = '"figure title" "figure list" "figure leave" "hints hints"';

/** The styles of a page almost as tall as it is wide, which leaves the character less room beside the rest. */
const SQUARISH = "@media (width >= 500px) and (height >= 480px) and (max-aspect-ratio: 3/2)";

/** How tall a row of the list is. */
const ROW = `max(${px(14)}, var(--finger, 0px))`;

namespace PartRow {
	export interface Props {
		look: Look;
		part: LookPart;
		/** Whether its options are the ones the pointer is among. */
		isOpen: boolean;
		/** The id of the options. */
		controls: string;
		t: I18n["t"];
	}
}

/** The row of a part, with its color when it is about one. It stays marked while its options are open. */
function PartRow(handle: Handle<PartRow.Props>) {
	return () => {
		let { controls, isOpen, look, part, t } = handle.props;
		let label = t(part === "mark" ? "look.details" : `look.${part}`);
		return (
			<button
				type="button"
				name="intent"
				value={`${PART_INTENT}${part}`}
				autofocus={part === LOOK_PARTS[0]}
				aria-label={`${label}: ${optionName(t, look, part)}`}
				aria-expanded={isOpen ? "true" : "false"}
				aria-controls={controls}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: ROW,
					margin: "0",
					padding: `${px(1)} ${px(3)} ${px(1)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					textTransform: "inherit",
					whiteSpace: "nowrap",
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
					"&[aria-expanded=true]": {
						color: INK.gold,
						background: INK.row,
						boxShadow: `inset ${px(1)} 0 0 ${INK.gold}`,
					},
				})}
			>
				<Pointer />
				<span mix={css({ marginInlineEnd: px(4) })}>{label}</span>
				<PartSwatch look={look} part={part} />
			</button>
		);
	};
}

/** Shows the screen. The page answers its bubbling `click`, `change` and `focusin` events. */
export function CharacterCreation(handle: Handle<CharacterCreation.Props>) {
	/**
	 * Takes the pointer to the line of the list a mouse moves over. With a part open it stays there, since the
	 * way to its options may cross other lines.
	 */
	function follow(event: PointerEvent): void {
		if (handle.props.isOpen || event.pointerType !== "mouse") return;
		let line = event.target instanceof Element ? event.target.closest("button") : null;
		if (line !== document.activeElement) line?.focus();
	}

	return () => {
		let { device, facing, hasPast, id, isOpen, look, part, pictures, t, tried } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div
						style={{
							"--closed": isOpen ? "none" : "grid",
							"--open": isOpen ? "block" : "none",
							"--beside": isOpen ? "hidden" : "visible",
						}}
						mix={css({
							display: "grid",
							gridTemplateAreas: PLACES,
							gridTemplateColumns: `${px(126)} auto minmax(0, 1fr)`,
							gridTemplateRows: "auto auto 1fr auto",
							columnGap: px(7),
							inlineSize: atMost(395),
							[SQUARISH]: {
								gridTemplateColumns: `${px(80)} auto minmax(0, 1fr)`,
								columnGap: px(5),
								"--figure-scale": "2",
							},
							[NARROW]: {
								gridTemplateAreas: NARROW_PLACES,
								gridTemplateColumns: `${px(98)} minmax(0, 1fr)`,
								gridTemplateRows: "auto 1fr auto auto auto",
								columnGap: px(6),
							},
							[SIDEWAYS]: {
								gridTemplateAreas: SIDEWAYS_PLACES,
								gridTemplateColumns: `${px(98)} minmax(0, 1fr)`,
								gridTemplateRows: "auto auto 1fr auto",
								inlineSize: atMost(480),
								marginBlock: px(-4),
							},
						})}
					>
						<div
							mix={css({
								gridArea: "title",
								whiteSpace: "nowrap",
								[NARROW]: { whiteSpace: "normal" },
							})}
						>
							<Heading id={`${id}-title`}>{t("create.title")}</Heading>
						</div>
						<p
							id={`${id}-note`}
							mix={css({
								gridArea: "note",
								justifySelf: "end",
								margin: `0 0 ${px(4)}`,
								color: INK.quiet,
								[NARROW]: { justifySelf: "start" },
								[SIDEWAYS]: { gridArea: "title", marginBlockEnd: px(2) },
							})}
						>
							{t("create.note")}
						</p>
						<div
							data-resting
							mix={css({
								gridArea: "figure",
								display: "grid",
								alignSelf: "stretch",
								[NARROW]: { alignSelf: "start" },
								[SIDEWAYS]: { blockSize: "0", minBlockSize: "100%" },
							})}
						>
							<Turntable pictures={pictures} facing={facing ?? (isOpen ? "down" : null)} t={t} />
						</div>
						<div
							role="group"
							aria-label={t("create.parts")}
							data-resting={isOpen ? "" : undefined}
							mix={[
								css({
									gridArea: "list",
									display: "grid",
									alignContent: "start",
									[NARROW]: { display: "var(--closed)", marginBlockStart: px(4) },
									[SIDEWAYS]: {
										display: "var(--closed)",
										gridTemplateColumns: "1fr 1fr",
										columnGap: px(4),
									},
								}),
								on<HTMLDivElement, "pointermove">("pointermove", follow),
							]}
						>
							{LOOK_PARTS.map((one) => (
								<PartRow
									key={one}
									look={look}
									part={one}
									isOpen={isOpen && one === part}
									controls={`${id}-options`}
									t={t}
								/>
							))}
						</div>
						<div
							data-resting={isOpen ? "" : undefined}
							mix={[
								css({
									gridArea: "leave",
									display: "grid",
									alignContent: "start",
									marginBlockStart: px(2),
									paddingBlockStart: px(2),
									borderBlockStart: `${px(1)} solid ${INK.seam}`,
									[NARROW]: {
										visibility: "var(--beside)",
										margin: "0",
										padding: "0",
										border: "0",
									},
									[SIDEWAYS]: {
										display: "var(--closed)",
										gridTemplateColumns: "repeat(4, auto)",
										justifyContent: "space-between",
									},
								}),
								on<HTMLDivElement, "pointermove">("pointermove", follow),
							]}
						>
							<Choice intent="shuffle">{t("create.random")}</Choice>
							<Choice intent="restore" isIdle={!hasPast}>
								{t("create.previous")}
							</Choice>
							<Choice intent="begin">{t("create.begin")}</Choice>
							<Choice intent="back">{t("title.cancel")}</Choice>
						</div>
						<div
							mix={css({
								gridArea: "options",
								minInlineSize: "0",
								[NARROW]: {
									gridArea: "list",
									display: "var(--open)",
									minBlockSize: `calc(${ROW} * ${LOOK_PARTS.length})`,
									marginBlockStart: px(4),
								},
								[SIDEWAYS]: {
									gridArea: "list / list / leave / list",
									display: "var(--open)",
									minBlockSize: `calc(${ROW} * 5 + ${px(5)})`,
								},
							})}
						>
							<LookOptions
								id={`${id}-options`}
								look={look}
								tried={tried}
								part={part}
								isOpen={isOpen}
								t={t}
							/>
						</div>
						{device === "touch" ? null : (
							<div
								aria-hidden="true"
								mix={css({
									gridArea: "hints",
									display: "flex",
									justifyContent: "end",
									gap: px(9),
									marginBlockStart: px(4),
									color: INK.quiet,
								})}
							>
								<MenuHint does="accept" device={device}>
									{t(isOpen ? "create.choose" : "create.open")}
								</MenuHint>
								<MenuHint does="back" device={device}>
									{t(isOpen ? "create.list" : "create.leave")}
								</MenuHint>
							</div>
						)}
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
