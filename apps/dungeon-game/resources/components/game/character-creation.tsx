/**
 * The screen a new playthrough opens with, the only place where the character's looks are chosen. Going
 * back leaves everything as it was, and once the player begins the look belongs to the playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Look } from "~/app/services/game/look";
import type { Wardrobe } from "~/resources/art/artwork";

import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";

import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { LookEditor } from "./look-editor";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace CharacterCreation {
	export interface Props {
		id: string;
		t: I18n["t"];
		look: Look;
		wardrobe: Wardrobe;
	}
}

/** The character's place on a phone, which cuts the empty rows over the hair and under the stone. */
const PLACE = { width: 80, height: 96, under: 6 } as const;

/** The parts on a phone held sideways, with the choices along the character and the way out under it. */
const SIDEWAYS_PARTS = '"title title note" "figure lists lists" "leave lists lists"';

/** The parts on a phone held upright, with what the screen says and the way out beside the character. */
const NARROW_PARTS = '"figure title" "figure note" "figure leave" "lists lists"';

/** Shows the choices. The page listens to its bubbling `change` and `click` events. */
export function CharacterCreation(handle: Handle<CharacterCreation.Props>) {
	return () => {
		let { id, look, t, wardrobe } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div
						mix={css({
							inlineSize: atMost(290),
							[NARROW]: {
								display: "grid",
								gridTemplateAreas: NARROW_PARTS,
								gridTemplateColumns: "auto 1fr",
								gridTemplateRows: "auto 1fr auto auto",
								columnGap: px(8),
							},
							[SIDEWAYS]: {
								display: "grid",
								gridTemplateAreas: SIDEWAYS_PARTS,
								gridTemplateColumns: `${px(PLACE.width)} auto 1fr`,
								gridTemplateRows: "auto 1fr auto",
								columnGap: px(8),
								inlineSize: atMost(428),
								marginBlock: px(-4),
							},
						})}
					>
						<div mix={css({ gridArea: "title" })}>
							<Heading id={`${id}-title`}>{t("create.title")}</Heading>
						</div>
						<p id={`${id}-note`} mix={css({ gridArea: "note", margin: "0", color: INK.quiet })}>
							{t("create.note")}
						</p>
						<div
							mix={css({
								display: "flex",
								alignItems: "start",
								gap: px(6),
								marginBlockStart: px(6),
								[NARROW]: { display: "contents" },
								[SIDEWAYS]: { display: "contents" },
							})}
						>
							<div
								mix={css({
									gridArea: "figure",
									position: "sticky",
									insetBlockStart: px(8),
									display: "grid",
									alignContent: "end",
									justifyContent: "center",
									inlineSize: px(98),
									overflow: "hidden",
									background: INK.well,
									boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
									[NARROW]: {
										position: "static",
										inlineSize: px(PLACE.width),
										blockSize: px(PLACE.height),
										marginBlockEnd: px(3),
										"--figure-scale": "2",
										"& > canvas": { marginBlockEnd: px(-PLACE.under) },
									},
									[SIDEWAYS]: {
										position: "static",
										alignSelf: "start",
										marginBlockStart: px(3),
										inlineSize: px(PLACE.width),
										blockSize: px(PLACE.height),
										"--figure-scale": "2",
										"& > canvas": { marginBlockEnd: px(-PLACE.under) },
									},
								})}
							>
								<Figure pictures={wardrobe.armored} scale={3} turns />
							</div>
							<div
								mix={css({
									inlineSize: px(186),
									[NARROW]: { display: "contents" },
									[SIDEWAYS]: { display: "contents" },
								})}
							>
								<div mix={css({ gridArea: "lists", minInlineSize: "0" })}>
									<LookEditor look={look} t={t} />
								</div>
								<div
									mix={css({
										gridArea: "leave",
										marginBlockStart: px(3),
										[NARROW]: { marginInlineStart: px(-4), "--columns": "auto auto" },
										[SIDEWAYS]: { marginBlockStart: "0" },
									})}
								>
									<Menu>
										<Choice intent="begin">{t("create.begin")}</Choice>
										<Choice intent="back">{t("title.cancel")}</Choice>
									</Menu>
								</div>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
