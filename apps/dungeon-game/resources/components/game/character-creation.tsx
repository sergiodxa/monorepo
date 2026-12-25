/**
 * The screen a new playthrough opens with, the only place where the character's looks are chosen: the
 * character on one side, and beside it one part of the choices at a time. Going back leaves everything
 * as it was, and once the player begins the look belongs to the playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Look } from "~/app/services/game/look";
import type { Facing } from "~/app/services/game/types";
import type { Wardrobe } from "~/resources/art/artwork";

import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";

import type { LookPart } from "./look-editor";

import { GameDialog } from "./game-dialog";
import { LOOK_PARTS, LookEditor } from "./look-editor";
import { Choice, Menu } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { Tabs } from "./tabs";
import { Turntable } from "./turntable";

namespace CharacterCreation {
	export interface Props {
		id: string;
		t: I18n["t"];
		look: Look;
		wardrobe: Wardrobe;
		/** The side the player turned the character to, or null while it turns on its own. */
		facing: Facing | null;
		/** Whether there is a look to go back to from a random one. */
		hasPast: boolean;
	}
}

/** Where each thing goes: the character on the left, with what changes all of it at once underneath. */
const PARTS = '"title title" "note note" "figure tabs" "figure lists" "chance leave"';

/** The same on a phone held sideways, with everything that is pressed once in a row along the bottom. */
const SIDEWAYS_PARTS =
	'"title tabs tabs" "figure lists lists" "note lists lists" "chance chance leave"';

/** The same on a phone held upright, with the way out beside the character and the choices below. */
const NARROW_PARTS =
	'"figure title" "figure note" "figure chance" "figure leave" "tabs tabs" "lists lists"';

/** How tall the choices are, by the tallest part, so the window stays still from one part to another. */
const LISTS = { wide: 138, narrow: 245, sideways: 162 } as const;

/** What the window has besides them on a phone. A shorter one leaves them only the room that is left. */
const AROUND = {
	narrow: px(226),
	sideways: `${px(17)} - 2 * max(var(--finger, 0px), ${px(14)})`,
} as const;

/** How tall a color is on a phone held sideways, which fits every part of the look in a short page. */
const SHORT_SWATCH = "min(var(--swatch, 0px), 32px)";

/** The height of the choices on a phone held one way or the other. */
function listsOn(phone: keyof typeof AROUND): string {
	return `min(${px(LISTS[phone])}, 100dvh - ${SAFE.top} - ${SAFE.bottom} - ${AROUND[phone]})`;
}

/** Shows the choices. The page listens to its bubbling `change` and `click` events. */
export function CharacterCreation(handle: Handle<CharacterCreation.Props>) {
	let part: LookPart = "hair";

	/** Opens another part. */
	function open(event: Event): void {
		if (!(event.target instanceof HTMLInputElement) || event.target.name !== "section") return;
		let { value } = event.target;
		part = LOOK_PARTS.find((one) => one === value) ?? part;
		void handle.update();
	}

	return () => {
		let { facing, hasPast, id, look, t, wardrobe } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div
						mix={[
							css({
								display: "grid",
								gridTemplateAreas: PARTS,
								gridTemplateColumns: `${px(98)} minmax(0, 1fr)`,
								gridTemplateRows: "auto auto auto 1fr auto",
								columnGap: px(6),
								inlineSize: atMost(290),
								[NARROW]: {
									gridTemplateAreas: NARROW_PARTS,
									gridTemplateRows: "auto 1fr auto auto auto auto",
								},
								[SIDEWAYS]: {
									gridTemplateAreas: SIDEWAYS_PARTS,
									gridTemplateColumns: `${px(118)} minmax(0, 1fr) auto`,
									gridTemplateRows: "auto minmax(0, 1fr) auto auto",
									inlineSize: atMost(480),
									marginBlock: px(-4),
								},
							}),
							on<HTMLDivElement, "change">("change", open),
						]}
					>
						<div mix={css({ gridArea: "title", [SIDEWAYS]: { alignSelf: "center" } })}>
							<Heading id={`${id}-title`}>{t("create.title")}</Heading>
						</div>
						<p
							id={`${id}-note`}
							mix={css({
								gridArea: "note",
								margin: `0 0 ${px(4)}`,
								color: INK.quiet,
								[SIDEWAYS]: { margin: `${px(3)} 0 0` },
							})}
						>
							{t("create.note")}
						</p>
						<div mix={css({ gridArea: "tabs", [NARROW]: { marginBlockStart: px(4) } })}>
							<Tabs
								autofocus
								label={t("create.parts")}
								value={part}
								sections={LOOK_PARTS.map((one) => ({ id: one, name: t(`look.parts.${one}`) }))}
							/>
						</div>
						<div
							mix={css({
								gridArea: "lists",
								minInlineSize: "0",
								minBlockSize: px(LISTS.wide),
								paddingBlockStart: px(3),
								[NARROW]: { minBlockSize: listsOn("narrow") },
								[SIDEWAYS]: {
									blockSize: listsOn("sideways"),
									minBlockSize: "0",
									overflow: "hidden auto",
									"--swatch-tall": SHORT_SWATCH,
								},
							})}
						>
							<LookEditor look={look} part={part} t={t} />
							<More />
						</div>
						<div
							mix={css({
								gridArea: "figure",
								display: "grid",
								alignSelf: "stretch",
								[SIDEWAYS]: { blockSize: "0", minBlockSize: "100%" },
							})}
						>
							<Turntable pictures={wardrobe.armored} facing={facing} t={t} />
						</div>
						<div
							data-grid
							mix={css({
								gridArea: "chance",
								[SIDEWAYS]: { justifySelf: "start", "--columns": "auto auto" },
							})}
						>
							<Menu>
								<Choice intent="shuffle">{t("create.random")}</Choice>
								<Choice intent="restore" isIdle={!hasPast}>
									{t("create.previous")}
								</Choice>
							</Menu>
						</div>
						<div
							data-grid
							mix={css({ gridArea: "leave", [SIDEWAYS]: { "--columns": "auto auto" } })}
						>
							<Menu>
								<Choice intent="begin">{t("create.begin")}</Choice>
								<Choice intent="back">{t("title.cancel")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
