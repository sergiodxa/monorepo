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

import { atMost, NARROW } from "~/app/services/play/page";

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

/** Shows the choices. The page listens to its bubbling `change` and `click` events. */
export function CharacterCreation(handle: Handle<CharacterCreation.Props>) {
	return () => {
		let { id, look, t, wardrobe } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div mix={css({ inlineSize: atMost(290) })}>
						<Heading id={`${id}-title`}>{t("create.title")}</Heading>
						<p id={`${id}-note`} mix={css({ margin: "0", color: INK.quiet })}>
							{t("create.note")}
						</p>
						<div
							mix={css({
								display: "flex",
								alignItems: "start",
								gap: px(6),
								marginBlockStart: px(6),
								[NARROW]: { flexDirection: "column", alignItems: "stretch" },
							})}
						>
							<div
								mix={css({
									position: "sticky",
									insetBlockStart: px(8),
									display: "grid",
									alignContent: "end",
									justifyContent: "center",
									inlineSize: px(98),
									overflow: "hidden",
									background: INK.well,
									boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
									[NARROW]: { position: "static", inlineSize: "auto" },
								})}
							>
								<Figure pictures={wardrobe.armored} scale={3} turns />
							</div>
							<div mix={css({ inlineSize: px(186), [NARROW]: { inlineSize: "auto" } })}>
								<LookEditor look={look} t={t} />
								<div mix={css({ marginBlockStart: px(3) })}>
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
