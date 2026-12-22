/**
 * The advisors' window: the few advisors with something to say, each as one card with their face,
 * their lines and, on request, their advice, above the whole team, where any advisor can be asked.
 * The city's figures stay in the inspector, the budget and the map views.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css, on } from "remix/component";

import type { AdvisorId } from "~/app/services/advisors/matters";

import { ADVISORS } from "~/app/services/advisors/matters";

import type { Speech } from "./advisors";
import type { Locale } from "./language";

import { DISPLAY_FONT, HUD_INSET } from "./hud";
import { Portrait } from "./portraits";

/** One advisor speaking, with their lines in rank order. */
export interface Talk {
	advisor: AdvisorId;
	speeches: ReadonlyArray<Speech>;
}

/** The edge colour of a line, by tone: trouble, something coming, good news. */
const TONE_COLORS = { problem: "#e03131", warning: "#f59f00", good: "#2f9e44" } as const;

/** A card's frame, edged in the colour of its most pressing line. */
function cardFrame(tone: Speech["tone"]) {
	return css({
		display: "grid",
		gap: "0.5rem",
		padding: "0.75rem",
		borderRadius: "14px",
		border: "1px solid var(--hud-edge)",
		borderInlineStart: `5px solid ${TONE_COLORS[tone]}`,
		background: "var(--hud-panel-flat)",
		scrollMarginBlock: "0.5rem",
		"&[data-picked]": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
	});
}

/** Who is speaking: face, name and area. */
function Speaker(handle: Handle<{ advisor: AdvisorId; locale: Locale }>) {
	return () => {
		let { advisor, locale } = handle.props;
		return (
			<header mix={css({ display: "flex", alignItems: "center", gap: "0.625rem" })}>
				<Portrait advisor={advisor} size={44} />
				<span mix={css({ display: "grid", lineHeight: "1.2" })}>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "0.9375rem" })}>
						{locale.t(`advisors.people.${advisor}.name`)}
					</strong>
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{locale.t(`advisors.people.${advisor}.area`)}
					</span>
				</span>
			</header>
		);
	};
}

/**
 * One line and, behind "What do you suggest?", its advice; a proposed bus line adds buttons with
 * `data-bus-advice` ("show" or "decline") for the page to open it on the map or decline it.
 */
function Line(handle: Handle<{ speech: Speech; locale: Locale }>) {
	return () => {
		let { speech, locale } = handle.props;
		return (
			<div
				data-matter={speech.matter}
				data-tone={speech.tone}
				mix={css({ display: "grid", gap: "0.375rem" })}
			>
				<p mix={css({ margin: "0", fontSize: "0.875rem", textWrap: "pretty" })}>{speech.line}</p>
				{speech.matter === "streets.bus-suggested" ? (
					<div mix={css({ display: "flex", gap: "0.375rem", flexWrap: "wrap" })}>
						<Button type="button" size="sm" data-bus-advice="show">
							{locale.t("advisors.ui.showLine")}
						</Button>
						<Button type="button" size="sm" variant="ghost" data-bus-advice="decline">
							{locale.t("advisors.ui.declineLine")}
						</Button>
					</div>
				) : null}
				{speech.advice === null ? null : (
					<details
						mix={css({
							"& > summary": {
								display: "inline-block",
								listStyle: "none",
								padding: "0.25rem 0.625rem",
								borderRadius: "8px",
								fontFamily: DISPLAY_FONT,
								fontSize: "0.8125rem",
								fontWeight: "800",
								background: "var(--hud-well)",
								cursor: "pointer",
							},
							"& > summary::-webkit-details-marker": { display: "none" },
							"& > summary:focus-visible": { outline: "3px solid var(--hud-accent)" },
							"&[open] > summary": { display: "none" },
						})}
					>
						<summary>{locale.t("advisors.ui.suggest")}</summary>
						<p
							mix={css({
								margin: "0",
								padding: "0.5rem 0.625rem",
								borderRadius: "10px",
								fontSize: "0.8125rem",
								background: "var(--hud-well)",
								textWrap: "pretty",
							})}
						>
							{speech.advice}
						</p>
					</details>
				)}
			</div>
		);
	};
}

/** An advisor with something to say: one card with every line they raise. */
function TalkCard(handle: Handle<{ talk: Talk; picked: boolean; locale: Locale }>) {
	return () => {
		let { talk, picked, locale } = handle.props;
		let tone = talk.speeches[0]?.tone ?? "good";
		return (
			<article
				data-advisor={talk.advisor}
				data-picked={picked ? "" : undefined}
				mix={cardFrame(tone)}
			>
				<Speaker advisor={talk.advisor} locale={locale} />
				{talk.speeches.map((speech) => (
					<Line key={speech.matter} speech={speech} locale={locale} />
				))}
			</article>
		);
	};
}

/**
 * The advisors' window body: who wants to talk, or a quiet line, above the team, which stays
 * pinned to the window's foot while the cards scroll. Picking a face brings that advisor forward.
 */
export function AdvisorsPanel(
	handle: Handle<{
		talks: ReadonlyArray<Talk>;
		locale: Locale;
		quiet: (advisor: AdvisorId) => string | null;
	}>,
) {
	let picked: AdvisorId | null = null;

	/** Picks `advisor`, or lets go of them when picked again, and shows their card. */
	function pick(advisor: AdvisorId) {
		picked = picked === advisor ? null : advisor;
		void handle.update().then(() => {
			let card = document.querySelector(`[data-advisors] [data-advisor="${advisor}"]`);
			card?.scrollIntoView({ block: "nearest" });
		});
	}

	return () => {
		let { talks, locale, quiet } = handle.props;
		let { t } = locale;
		let talking = new Set(talks.map((talk) => talk.advisor));
		let calm = picked !== null && !talking.has(picked) ? picked : null;
		let calmLine = calm === null ? null : quiet(calm);
		return (
			<section data-advisors mix={css({ display: "grid", gap: "0.75rem" })}>
				{talks.length === 0 ? (
					<p mix={css({ margin: "0", fontSize: "0.875rem", color: "var(--hud-muted)" })}>
						{t("advisors.ui.nobody")}
					</p>
				) : (
					talks.map((talk) => (
						<TalkCard
							key={talk.advisor}
							talk={talk}
							picked={talk.advisor === picked}
							locale={locale}
						/>
					))
				)}
				{calm === null ? null : (
					<article data-advisor={calm} data-calm mix={cardFrame("good")}>
						<Speaker advisor={calm} locale={locale} />
						{calmLine === null ? null : (
							<p mix={css({ margin: "0", fontSize: "0.875rem", textWrap: "pretty" })}>{calmLine}</p>
						)}
					</article>
				)}
				<ul
					aria-label={t("advisors.ui.title")}
					data-team-row
					mix={css({
						position: "sticky",
						insetBlockEnd: `calc(-1 * ${HUD_INSET})`,
						zIndex: "1",
						display: "flex",
						flexWrap: "wrap",
						gap: "0.375rem",
						margin: `0 calc(-1 * ${HUD_INSET}) calc(-1 * ${HUD_INSET})`,
						padding: `0.5rem ${HUD_INSET} ${HUD_INSET}`,
						listStyle: "none",
						background: "var(--hud-panel-flat)",
						borderBlockStart: "1px solid var(--hud-edge)",
					})}
				>
					{ADVISORS.map((advisor) => {
						let label = `${t(`advisors.people.${advisor}.name`)} · ${t(`advisors.people.${advisor}.area`)}`;
						return (
							<li key={advisor}>
								<button
									type="button"
									data-team={advisor}
									aria-label={label}
									aria-pressed={picked === advisor ? "true" : "false"}
									title={label}
									mix={[
										css({
											display: "grid",
											padding: "2px",
											border: "0",
											borderRadius: "999px",
											background: "transparent",
											cursor: "pointer",
											'&[aria-pressed="true"]': { outline: "3px solid var(--hud-accent)" },
											"&:focus-visible": {
												outline: "3px solid var(--hud-accent)",
												outlineOffset: "2px",
											},
										}),
										on("click", () => pick(advisor)),
									]}
								>
									<Portrait advisor={advisor} size={30} quiet={!talking.has(advisor)} />
								</button>
							</li>
						);
					})}
				</ul>
			</section>
		);
	};
}
