/**
 * What gems would make of a piece, with the properties to pick one from. Picking one only leads to the
 * question that spends them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Improvement } from "~/app/services/game/gems";
import type { Equipment } from "~/app/services/game/types";

import { improvementLines } from "~/app/services/play/gem-words";
import { itemName } from "~/app/services/play/items";
import { atMost, SIDEWAYS } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace GemMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		item: Equipment;
		step: Improvement;
	}
}

/** Shows the change and its choices. Each one has the `intent` `gem-` with its place in the offer. */
export function GemMenu(handle: Handle<GemMenu.Props>) {
	return () => {
		let { id, item, step, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(220), [SIDEWAYS]: { inlineSize: atMost(330) } })}>
						<Heading id={`${id}-title`}>{t("gems.title", { item: itemName(t, item) })}</Heading>
						<div id={`${id}-note`} mix={css({ margin: `${px(4)} 0 ${px(5)}` })}>
							{improvementLines(t, item, step).map((line) => (
								<p key={line} mix={css({ margin: "0", color: INK.quiet })}>
									{line}
								</p>
							))}
							<p mix={css({ margin: `${px(4)} 0 0`, color: INK.gold })}>{t("gems.pick")}</p>
						</div>
						<Menu>
							{step.choices.map(({ effect }, index) => (
								<Choice key={effect} intent={`gem-${index}`} autofocus={index === 0}>
									<span mix={css({ display: "grid", whiteSpace: "normal" })}>
										<span>{t(`items.effects.${effect}`)}</span>
										<span mix={css({ color: INK.quiet })}>{t(`items.about.${effect}`)}</span>
									</span>
								</Choice>
							))}
							<Choice key="back" closes={id}>
								{t("gems.back")}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
