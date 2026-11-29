/**
 * Live preview for `PaymentCard`: a physical debit card in the brand's colour beside a
 * frozen virtual card in ink, every number on them a masked placeholder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { PaymentCard } from "@sdxc/ui/finance/payment-card";

/** The source the page shows, matching the markup below. */
const CODE = `<PaymentCard label="Everyday card ending 4821">
	<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
	<PaymentCard.Number>4821</PaymentCard.Number>
	<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
	<PaymentCard.Expiry><PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>09/29</PaymentCard.Expiry>
	<PaymentCard.Network>debit</PaymentCard.Network>
</PaymentCard>
<PaymentCard label="Online card ending 0937, frozen" kind="virtual" tone="ink">
	<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
	<PaymentCard.Tag>Virtual</PaymentCard.Tag>
	<PaymentCard.Number>0937</PaymentCard.Number>
	<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
	<PaymentCard.Expiry><PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>03/27</PaymentCard.Expiry>
	<PaymentCard.Network>debit</PaymentCard.Network>
	<PaymentCard.Frozen>Frozen</PaymentCard.Frozen>
</PaymentCard>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={raw({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
				gap: "1.25rem",
				inlineSize: "100%",
				maxInlineSize: "40rem",
				marginBlock: "1.5rem",
			})}
		>
			<PaymentCard label="Everyday card ending 4821">
				<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
				<PaymentCard.Number>4821</PaymentCard.Number>
				<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
				<PaymentCard.Expiry>
					<PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>09/29
				</PaymentCard.Expiry>
				<PaymentCard.Network>debit</PaymentCard.Network>
			</PaymentCard>
			<PaymentCard label="Online card ending 0937, frozen" kind="virtual" tone="ink">
				<PaymentCard.Brand>Tuppence</PaymentCard.Brand>
				<PaymentCard.Tag>Virtual</PaymentCard.Tag>
				<PaymentCard.Number>0937</PaymentCard.Number>
				<PaymentCard.Holder>Noor Halvorsen</PaymentCard.Holder>
				<PaymentCard.Expiry>
					<PaymentCard.ExpiryLabel>Exp</PaymentCard.ExpiryLabel>03/27
				</PaymentCard.Expiry>
				<PaymentCard.Network>debit</PaymentCard.Network>
				<PaymentCard.Frozen>Frozen</PaymentCard.Frozen>
			</PaymentCard>
		</div>
	),
};
