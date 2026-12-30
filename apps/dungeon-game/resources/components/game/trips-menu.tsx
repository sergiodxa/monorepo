/**
 * The trips somebody sells: home, and down to the cities the character has been to, each with its price
 * and beside what there is to pay with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Trip } from "~/app/services/game/world/encounter";

import { OFFER_INTENT } from "~/app/services/play/menu-events";
import { atMost } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";
import { ATTENDANTS } from "~/resources/art/strata/residents";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Token } from "./item-icon";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace Coins {
	export interface Props {
		count: number;
		label: string;
	}
}

/** An amount of coins, with its drawing. */
function Coins(handle: Handle<Coins.Props>) {
	return () => (
		<span mix={css({ display: "flex", gap: px(3) })}>
			{handle.props.count}
			<span mix={css({ paddingBlockStart: px(2) })}>
				<Token of="coin" label={handle.props.label} />
			</span>
		</span>
	);
}

namespace Fare {
	export interface Props {
		trip: Trip;
		name: string;
		coins: string;
		autofocus: boolean;
	}
}

/** One trip. Under a finger the first touch only takes the pointer to it. */
function Fare(handle: Handle<Fare.Props>) {
	return () => {
		let { autofocus, coins, name, trip } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={`${OFFER_INTENT}${trip.to}`}
				autofocus={autofocus}
				aria-disabled={trip.isAffordable ? undefined : "true"}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(1)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					whiteSpace: "nowrap",
					textAlign: "start",
					cursor: "pointer",
					"&[aria-disabled]": { color: INK.faint },
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&[aria-disabled]:focus": { color: INK.quiet },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span mix={css({ flex: "1", paddingInlineEnd: px(8) })}>{name}</span>
				<Coins count={trip.price} label={coins} />
			</button>
		);
	};
}

namespace TripsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		trips: ReadonlyArray<Trip>;
		/** What the character can pay with, savings included. */
		funds: number;
		/** Whether the trip just asked for costs more than that. */
		isRefused: boolean;
	}
}

/** Shows the trips. The page takes them as offers, and any other choice stays here. */
export function TripsMenu(handle: Handle<TripsMenu.Props>) {
	return () => {
		let { funds, id, isRefused, t, trips } = handle.props;
		let hasCities = trips.some(({ to }) => to > 0);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf(ATTENDANTS.carrier)}>
							<div mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
								<Heading id={`${id}-title`}>{t("world.trips.title")}</Heading>
								<Coins count={funds} label={t("trade.coins")} />
							</div>
							<p
								id={`${id}-note`}
								role="status"
								mix={css({ margin: `${px(4)} 0 ${px(6)}`, minBlockSize: px(24) })}
							>
								{isRefused ? (
									<span mix={css({ color: "#ffa878" })}>{t("world.trips.refused")}</span>
								) : (
									t(hasCities ? "world.trips.note" : "world.trips.none")
								)}
							</p>
						</Speaking>
						<Menu>
							{trips.map((trip, index) => (
								<Fare
									key={trip.to}
									trip={trip}
									name={
										trip.to === 0
											? t("world.trips.home")
											: t("world.trips.city", { floor: trip.to })
									}
									coins={t("trade.coins")}
									autofocus={index === 0}
								/>
							))}
							<Choice intent="back">{t("world.trips.stay")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
