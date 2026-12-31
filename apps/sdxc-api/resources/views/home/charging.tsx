/**
 * How a call is paid for: the four steps of an x402 payment, and what stays free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { counterIncrement, counterReset, pseudoContent, raw } from "@sdxc/u/general";
import { flex, flexCol, gap, grid, gridTemplate, inlineFlex, items, justify } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { before } from "@sdxc/u/state";
import { leading, tabularNums, weight } from "@sdxc/u/typography";

import {
	INLINE_CODE,
	LINK,
	SECTION,
	SECTION_HEADING,
	SECTION_LEAD,
} from "~/resources/views/home/styles";

/**
 * Renders the `#pay` section.
 *
 * @returns The render function producing the section.
 */
export default function Charging() {
	return () => (
		<section id="pay" mix={SECTION} aria-labelledby="pay-heading">
			<h2 id="pay-heading" mix={SECTION_HEADING}>
				How charging works
			</h2>
			<p mix={SECTION_LEAD}>
				Every priced call uses the{" "}
				<a href="https://x402.org/" mix={LINK}>
					x402
				</a>{" "}
				protocol. No API keys, no accounts — a wallet settles USDC on the configured network.
			</p>
			<ol
				mix={[
					m(0),
					p(0),
					flex(),
					flexCol(),
					gap(3),
					counterReset("step"),
					raw({ listStyle: "none" }),
				]}
			>
				{[
					"Call an operation or MCP tool without payment.",
					"The server answers HTTP 402 with a PAYMENT-REQUIRED header (amount, network, destination).",
					"Your client signs a payment and retries with PAYMENT-SIGNATURE.",
					"We verify and settle through a facilitator, then return the result with PAYMENT-RESPONSE.",
				].map((step) => (
					<li
						key={step}
						mix={[
							grid(),
							gridTemplate({ columns: "1.35rem 1fr" }),
							gap(3),
							items("baseline"),
							counterIncrement("step"),
							before([
								pseudoContent("counter(step)"),
								inlineFlex(),
								items("center"),
								justify("center"),
								tabularNums(),
								weight("semibold"),
								raw({
									width: "1.35rem",
									height: "1.35rem",
									borderRadius: "999px",
									background: "var(--apis-accent)",
									color: "var(--apis-ink)",
									fontSize: "0.72rem",
									lineHeight: "1",
									translate: "0 0.12em",
								}),
							]),
						]}
					>
						<span mix={[leading("normal")]}>{step}</span>
					</li>
				))}
			</ol>
			<p mix={[raw({ margin: "1.25rem 0 0", color: "var(--apis-ink-soft)", fontSize: "0.95rem" })]}>
				<code mix={INLINE_CODE}>GET /</code>, <code mix={INLINE_CODE}>GET /v1</code>,{" "}
				<code mix={INLINE_CODE}>GET /health</code> and MCP discovery stay free. Only running an
				operation charges.
			</p>
		</section>
	);
}
