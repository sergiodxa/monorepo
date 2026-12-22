/**
 * The panel that asks another government for an agreement from the tool that needs it: what is
 * asked, the terms the player picks and reads before sending, and the answer in the same place,
 * so a deal is never proposed blind or answered somewhere the player is not looking.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

/** What came back for the last request: accepted or refused, in the engine's words. */
export interface AgreementAnswer {
	ok: boolean;
	text: string;
}

/**
 * A request as a form: its `title`, the fields and terms as children, and a submit button named
 * by `ask`. While an agreement holds, `held` replaces the form with what it secures.
 */
export function AgreementRequest(
	handle: Handle<{
		title: string;
		/** Why the request matters to what the player is building. */
		lead?: string;
		ask: string;
		/** A line saying what the agreement in force secures; the form is hidden while it holds. */
		held?: string;
		answer?: AgreementAnswer;
		children?: RemixNode;
	}>,
) {
	return () => {
		let { answer, ask, children, held, lead, title } = handle.props;
		return (
			<form
				data-agreement-request
				aria-label={title}
				mix={css({
					display: "grid",
					gap: "0.375rem",
					fontSize: "0.8125rem",
					maxInlineSize: "22rem",
				})}
			>
				<strong>{title}</strong>
				{held === undefined ? (
					<>
						{lead === undefined ? null : <span>{lead}</span>}
						{children}
						<div>
							<Button type="submit" size="sm">
								{ask}
							</Button>
						</div>
					</>
				) : (
					<span data-agreement-held>{held}</span>
				)}
				{answer === undefined ? null : (
					<span
						data-agreement-answer
						data-refused={answer.ok ? undefined : ""}
						mix={css({ fontWeight: "700", "&[data-refused]": { color: "#b3261e" } })}
					>
						{answer.text}
					</span>
				)}
			</form>
		);
	};
}
