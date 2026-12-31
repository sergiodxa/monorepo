/**
 * Payment cards in each tone, a virtual one without chip, a frozen one frosted over, and the
 * same card at the width of a list and of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { PaymentCard } from "./payment-card.js";

/** Props {@link Card} reads. */
interface CardProps {
	name: string;
	number: string;
	expiry: string;
	kind?: PaymentCard.Props["kind"];
	tone?: PaymentCard.Tone;
	frozen?: boolean;
}

/** One of the account's cards, with the tag and the frost its state asks for. */
function Card(handle: Handle<CardProps>) {
	return () => {
		let { name, number, expiry, kind, tone, frozen = false } = handle.props;
		return (
			<PaymentCard
				label={`${name} card ending ${number}${frozen ? ", frozen" : ""}`}
				kind={kind}
				tone={tone}
			>
				<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
				{kind === "virtual" ? <PaymentCard.Tag>Virtual</PaymentCard.Tag> : null}
				<PaymentCard.Number>{number}</PaymentCard.Number>
				<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
				<PaymentCard.Expiry>
					<PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>
					{expiry}
				</PaymentCard.Expiry>
				<PaymentCard.Network>debit</PaymentCard.Network>
				{frozen ? <PaymentCard.Frozen>Frozen</PaymentCard.Frozen> : null}
			</PaymentCard>
		);
	};
}

export default {
	tones: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
				gap: "1.25rem",
				maxInlineSize: "60rem",
			})}
		>
			<Card name="Everyday" number="4821" expiry="09/29" />
			<Card name="Travel" number="7310" expiry="01/30" tone="ink" />
			<Card name="Household" number="5562" expiry="11/28" tone="neutral" />
		</div>
	),
	virtualAndFrozen: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
				gap: "1.25rem",
				maxInlineSize: "60rem",
			})}
		>
			<Card name="Online" number="0937" expiry="03/27" kind="virtual" />
			<Card name="Online" number="0937" expiry="03/27" kind="virtual" tone="ink" frozen />
			<Card name="Household" number="5562" expiry="11/28" tone="neutral" frozen />
		</div>
	),
	widths: () => (
		<div mix={css({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "1.25rem" })}>
			<div mix={css({ inlineSize: "9rem" })}>
				<Card name="Everyday" number="4821" expiry="09/29" />
			</div>
			<div mix={css({ inlineSize: "min(100%, 26rem)" })}>
				<Card name="Everyday" number="4821" expiry="09/29" />
			</div>
		</div>
	),
} satisfies Stories;
