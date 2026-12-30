/**
 * The window of the showcase at home: the Collection on its shelves, where pressing a piece takes it to the
 * bag, and one button that puts in every piece of the bag that belongs there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Progress } from "~/app/services/game/types";

import { atMost, NARROW } from "~/app/services/play/page";
import { collectionIn } from "~/app/services/play/showcase";

import { CollectionShelves } from "./collection-shelves";
import { GameDialog } from "./game-dialog";
import { Rule } from "./inventory-menu";
import { FOOTED } from "./item-slot";
import { Choice } from "./menu";
import { Heading, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The room inside the window, on a wide page and on a narrow one. */
const WIDTH = { wide: 286, narrow: 206 } as const;

namespace CollectionMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** What just happened. */
		says: string;
	}
}

/** Shows the Collection. The page listens to its bubbling `click` events. */
export function CollectionMenu(handle: Handle<CollectionMenu.Props>) {
	return () => {
		let { id, progress, says, t } = handle.props;
		let collection = collectionIn(progress);
		let isEmpty = collection.sets.length === 0 && collection.groups.length === 0;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						mix={css({
							...FOOTED,
							inlineSize: atMost(WIDTH.wide),
							[NARROW]: { ...FOOTED[NARROW], inlineSize: atMost(WIDTH.narrow) },
						})}
					>
						<div>
							<Heading id={`${id}-title`}>{t("belongings.collection.title")}</Heading>
							<p
								role="status"
								mix={css({
									minBlockSize: "1lh",
									margin: "0",
									[NARROW]: { minBlockSize: "2lh" },
								})}
							>
								{says}
							</p>
						</div>
						<CollectionShelves t={t} progress={progress} collection={collection} />
						<div mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(12) })}>
							<Choice intent="collect-all" autofocus={isEmpty}>
								{t("belongings.collection.storeAll")}
							</Choice>
							<Choice intent="back">{t("belongings.collection.leave")}</Choice>
						</div>
						<Rule />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
