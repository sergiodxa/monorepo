/**
 * The notice board of the Guild: a paper for everybody who offers their company today, with whoever is
 * hired first, beside all there is to know about the one the pointer is on before signing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { css } from "remix/component";

import type { Offer } from "~/app/services/game/companions/hiring";
import type { TrustStep } from "~/app/services/game/companions/state";

import { TRUST } from "~/app/services/game/companions/balance";
import { SHARE } from "~/app/services/play/company-words";
import { OFFER_INTENT } from "~/app/services/play/focus";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { drawPortrait, PORTRAIT_SIZE } from "~/resources/art/creatures/portraits";
import { PERSON_SIZE, personFrames, personPalette } from "~/resources/art/people";

import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** How many times its size somebody is drawn on their paper. */
const FIGURE = 2;

/** What the window takes besides the papers, and on a narrow page besides the details too. */
const AROUND = { wide: 62, narrow: 214 } as const;

/** The color of what the character cannot pay. */
const SHORT = "#ffa878";

/** A mark for each step of trust: one reached, and one still to come. */
const PIP = {
	grid: ["..o..", ".oto.", "ottto", ".oto.", "..o.."],
	reached: { o: "#c08838", t: "#ffdf6a" },
	ahead: { o: "#3a4488", t: "#141844" },
} as const;

namespace Trust {
	export interface Props {
		t: I18n["t"];
		value: TrustStep;
	}
}

/** How much somebody trusts the character, as marks and in words. */
function Trust(handle: Handle<Trust.Props>) {
	return () => {
		let { t, value } = handle.props;
		return (
			<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(5) })}>
				<span mix={css({ display: "flex", alignItems: "center", gap: px(2) })}>
					{TRUST.trips.map((trips, step) => (
						<PixelIcon
							key={trips}
							grid={PIP.grid}
							palette={step < value ? PIP.reached : PIP.ahead}
						/>
					))}
				</span>
				<span>{t(`company.trust.${value}`)}</span>
			</span>
		);
	};
}

namespace Paper {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
		autofocus: boolean;
	}
}

/** The paper of somebody on the board. Pressing it asks before anything changes. */
function Paper(handle: Handle<Paper.Props>) {
	return () => {
		let { autofocus, offer, t } = handle.props;
		let { isGuest, isHired, price, refusal, way, who } = offer;
		let hired = t(isGuest ? "company.guest" : "company.hired");
		let color = iife(() => {
			if (isHired) return INK.rise;
			if (refusal === null) return INK.gold;
			return refusal === "coins" ? SHORT : INK.faint;
		});
		return (
			<button
				type="button"
				name="intent"
				value={`${OFFER_INTENT}${who}`}
				autofocus={autofocus}
				data-offer
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.text,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span mix={css({ flex: "1", minInlineSize: "0" })}>
					<span mix={css({ display: "flex", justifyContent: "space-between", gap: px(6) })}>
						<span>{t(`people.${who}.name`)}</span>
						<span style={{ color }}>{isHired ? hired : t("amounts.whole", { count: price })}</span>
					</span>
					<span mix={css({ display: "block", color: INK.quiet })}>
						{t(`company.ways.${way}.name`)}
					</span>
				</span>
			</button>
		);
	};
}

namespace Likeness {
	export interface Props {
		who: Offer["who"];
	}
}

/** How somebody looks on their paper: the one who went before has the portrait of their conversations. */
function Likeness(handle: Handle<Likeness.Props>) {
	return () => {
		let { who } = handle.props;
		if (who === "noa") {
			let above = PERSON_SIZE.height * FIGURE - PORTRAIT_SIZE;
			return (
				<div mix={css({ paddingBlockStart: px(above) })}>
					<PixelIcon {...drawPortrait("forerunner", "rest")} />
				</div>
			);
		}
		return (
			<div style={{ scale: `${FIGURE}` }} mix={css({ transformOrigin: "0 0" })}>
				<PixelIcon grid={personFrames(who).down[0]!} palette={personPalette(who)} />
			</div>
		);
	};
}

namespace Details {
	export interface Props {
		t: I18n["t"];
		offer: Offer;
	}
}

/** All there is to know about somebody: how they fight, their signature move, their trust and their price. */
function Details(handle: Handle<Details.Props>) {
	return () => {
		let { offer, t } = handle.props;
		let { god, isGuest, isHired, letter, level, price, trust, way, who } = offer;
		return (
			<div>
				<div mix={css({ display: "flex", gap: px(8) })}>
					<div
						mix={css({
							flex: "none",
							inlineSize: px(PERSON_SIZE.width * FIGURE),
							blockSize: px(PERSON_SIZE.height * FIGURE),
							background: INK.well,
							outline: `${px(1)} solid ${INK.seam}`,
						})}
					>
						<Likeness who={who} />
					</div>
					<div mix={css({ flex: "1", minInlineSize: "0" })}>
						<h3 mix={css({ margin: "0", font: "inherit", color: INK.gold })}>
							{t(`people.${who}.name`)}
						</h3>
						<div mix={css({ color: INK.quiet })}>
							{`${t(`gods.${god}.name`)}. ${t("company.strength", { level, letter })}`}
						</div>
						<Trust t={t} value={trust} />
						{isGuest ? (
							<div>{t("company.free")}</div>
						) : (
							<div>
								<span mix={css({ color: INK.quiet })}>
									{t(isHired ? "company.back" : "company.advance")}
								</span>{" "}
								{t("company.price", { price })}{" "}
								{isHired ? null : (
									<span mix={css({ color: INK.quiet })}>
										{t("company.share", { share: SHARE })}
									</span>
								)}
							</div>
						)}
					</div>
				</div>
				<p mix={css({ margin: `${px(4)} 0 0` })}>{t(`company.ways.${way}.about`)}</p>
				<p mix={css({ margin: `${px(3)} 0 0` })}>
					<span mix={css({ color: INK.gold })}>{t(`company.signatures.${who}.name`)}</span>
					{". "}
					{t(`company.signatures.${who}.about`)}{" "}
					<span mix={css({ color: INK.rise })}>{t("company.opening")}</span>
				</p>
			</div>
		);
	};
}

namespace CompanyMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** What the board says now. */
		says: string;
		offers: ReadonlyArray<Offer>;
		/** Whoever the pointer was on last. */
		chosen: Offer | null;
		coins: number;
		/** How many are hired, and how many can be at once. */
		places: { count: number; most: number };
	}
}

/** Shows the papers beside the details of one, or under them on a narrow page. */
export function CompanyMenu(handle: Handle<CompanyMenu.Props>) {
	return () => {
		let { chosen, coins, id, offers, places, says, t } = handle.props;
		let page = `100dvh - ${SAFE.top} - ${SAFE.bottom}`;
		if (chosen === null) {
			return (
				<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
					<Panel voice="person">
						<div mix={css({ inlineSize: atMost(212) })}>
							<Heading id={`${id}-title`}>{t("company.title")}</Heading>
							<p id={`${id}-note`} mix={css({ margin: `${px(5)} 0 ${px(7)}` })}>
								{t(places.most === 0 ? "company.empty.before" : "company.empty.today")}
							</p>
							<Menu>
								<Choice intent="back" autofocus>
									{t("company.leave")}
								</Choice>
							</Menu>
						</div>
					</Panel>
				</GameDialog>
			);
		}
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says`}>
				<Panel voice="person">
					<div
						mix={css({
							inlineSize: atMost(300),
							[NARROW]: { inlineSize: atMost(212) },
							[SIDEWAYS]: { inlineSize: atMost(390) },
						})}
					>
						<div mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(10) })}>
							<Heading id={`${id}-title`}>{t("company.title")}</Heading>
							<span mix={css({ marginInlineStart: "auto", color: INK.quiet })}>
								{t("company.places", places)}
							</span>
							<span>{t("company.coins", { coins })}</span>
						</div>
						<p
							id={`${id}-says`}
							aria-live="polite"
							mix={css({
								margin: `${px(2)} 0 0`,
								minBlockSize: "2lh",
								[SIDEWAYS]: { minBlockSize: "1lh" },
							})}
						>
							{says}
						</p>
						<div
							data-grid
							mix={css({
								display: "grid",
								gridTemplateColumns: `${px(96)} minmax(0, 1fr)`,
								gridTemplateRows: "minmax(0, 1fr) auto",
								columnGap: px(10),
								marginBlockStart: px(4),
								[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "none" },
							})}
						>
							<div
								mix={css({
									gridRow: "1 / span 2",
									maxBlockSize: `calc(${page} - ${px(AROUND.wide)})`,
									marginInlineStart: px(-4),
									overflowY: "auto",
									overscrollBehavior: "contain",
									touchAction: "pan-y",
									scrollbarWidth: "none",
									[NARROW]: {
										gridRow: "2",
										maxBlockSize: `max(${px(54)}, calc(${page} - ${px(AROUND.narrow)} - var(--finger, 0px)))`,
										marginInlineEnd: px(-4),
									},
								})}
							>
								<Menu>
									{offers.map((offer, index) => (
										<Paper key={offer.who} t={t} offer={offer} autofocus={index === 0} />
									))}
								</Menu>
							</div>
							<div
								aria-live="polite"
								mix={css({
									minBlockSize: "12lh",
									[SIDEWAYS]: { minBlockSize: "9lh" },
									[NARROW]: { gridRow: "1", minBlockSize: "12lh", marginBlockEnd: px(4) },
								})}
							>
								<Details t={t} offer={chosen} />
							</div>
							<div mix={css({ marginInline: px(-4) })}>
								<Menu>
									<Choice intent="back">{t("company.leave")}</Choice>
								</Menu>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
