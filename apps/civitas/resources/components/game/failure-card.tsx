/**
 * The window over the map when the engine stopped: what happened, the error for a bug report
 * with a button that copies it, and what the player can load next. Its buttons carry
 * `data-failure` for the page to act on; "Ciudad nueva" opens the new city dialog itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { EngineFailure } from "~/app/services/simulation/protocol";

import type { Locale } from "./language";

import { failureNotice } from "./engine-version";
import { DISPLAY_FONT, hudSurface } from "./hud";

/**
 * The stopped engine's window. The card keeps every line inside its width, however long the
 * error's unbroken words, so on a phone the text wraps and the trace scrolls in its own box.
 */
export function FailureCard(
	handle: Handle<{
		locale: Locale;
		failure: EngineFailure;
		/** Whether loading the last save stopped again on the same error. */
		repeated: boolean;
		/** When the player's own save was made, offered when the last one is a dead end. */
		save: number | null;
		/** Whether the details were just copied, so the button confirms it. */
		copied: boolean;
		/** The id of the dialog that founds a new city. */
		newCity: string;
	}>,
) {
	return () => {
		let { copied, failure, locale, newCity, repeated, save } = handle.props;
		let { t } = locale;
		let shown = failureNotice(locale, failure, { repeated, save });
		return (
			<section
				role="alert"
				aria-labelledby="engine-failure-title"
				data-failure-card
				mix={[
					hudSurface(),
					css({
						position: "absolute",
						insetBlockStart: "50%",
						insetInlineStart: "50%",
						transform: "translate(-50%, -50%)",
						inlineSize: "min(28rem, calc(100% - 2rem))",
						maxBlockSize: "calc(100% - 2rem)",
						overflowY: "auto",
						boxSizing: "border-box",
						display: "grid",
						gridTemplateColumns: "minmax(0, 1fr)",
						gap: "0.75rem",
						padding: "1rem 1.25rem",
						borderRadius: "18px",
						zIndex: "6",
						"& p": { margin: "0", overflowWrap: "anywhere" },
					}),
				]}
			>
				<h2
					id="engine-failure-title"
					mix={css({ margin: "0", fontFamily: DISPLAY_FONT, fontSize: "1.25rem" })}
				>
					{shown.title}
				</h2>
				<p>{shown.text}</p>
				<details>
					<summary mix={css({ cursor: "pointer", fontSize: "0.8125rem" })}>
						{t("start.details")}
					</summary>
					<pre
						data-failure-detail
						mix={css({
							margin: "0.5rem 0 0",
							maxBlockSize: "10rem",
							overflow: "auto",
							fontSize: "0.75rem",
							whiteSpace: "pre-wrap",
							overflowWrap: "anywhere",
						})}
					>
						{failure.detail}
					</pre>
				</details>
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })}>
					{shown.retry === "last" ? (
						<Button type="button" data-failure="reload">
							{t("start.reload")}
						</Button>
					) : null}
					{shown.retry === "save" ? (
						<Button type="button" data-failure="load-save">
							{t("start.loadSave")}
						</Button>
					) : null}
					<Button
						type="button"
						variant={shown.retry === null ? "solid" : "outline"}
						commandfor={newCity}
						command="show-modal"
					>
						{t("start.newCityButton")}
					</Button>
					<Button type="button" variant="ghost" data-failure="copy">
						{copied ? t("start.copied") : t("start.copyDetails")}
					</Button>
				</div>
			</section>
		);
	};
}
