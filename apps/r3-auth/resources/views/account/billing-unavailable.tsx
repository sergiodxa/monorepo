/**
 * What Billing shows when the payment platform's page could not be opened: why, and the one thing
 * to do about it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CreditCardIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

namespace BillingUnavailableView {
	export interface Props {
		title: string;
		description: string;
		action: { label: string; href: string };
	}
}

/** The way out loads a whole document, since trying again may leave for another site. */
export default function BillingUnavailableView(handle: Handle<BillingUnavailableView.Props>) {
	return () => {
		let { title, description, action } = handle.props;
		return (
			<Empty>
				<Empty.Icon>
					<CreditCardIcon />
				</Empty.Icon>
				<Empty.Title>{title}</Empty.Title>
				<Empty.Description>{description}</Empty.Description>
				<Empty.Action>
					<LinkButton
						href={action.href}
						color="neutral"
						variant="surface"
						size="sm"
						data-rmx-document=""
					>
						{action.label}
					</LinkButton>
				</Empty.Action>
			</Empty>
		);
	};
}
