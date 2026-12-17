/**
 * Tells a person, above everything else on the page, that support is waiting for their answer,
 * since a request closes on its own and nobody can help them until then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LifeBuoyIcon } from "@sdxc/icons";
import { Alert, LinkButton } from "@sdxc/ui";

import { PageNotice } from "~/resources/components/page-notice";
import routes from "~/routes/web";

export namespace SupportNotice {
	export interface Props {
		/** Who asks and for which app, or how many requests there are. */
		title: string;
		/** When the next request closes. */
		description: string;
		/** The link to the page that answers. */
		action: string;
	}
}

/** Renders the notice. It must be its page's first child. */
export function SupportNotice(handle: Handle<SupportNotice.Props>) {
	return () => {
		let { title, description, action } = handle.props;
		return (
			<PageNotice color="warning">
				<Alert.Icon>
					<LifeBuoyIcon />
				</Alert.Icon>
				<Alert.Content>
					<Alert.Title>{title}</Alert.Title>
					<Alert.Description>{description}</Alert.Description>
				</Alert.Content>
				<Alert.Action>
					<LinkButton href={routes.account.support.index.href()} color="warning" size="sm">
						{action}
					</LinkButton>
				</Alert.Action>
			</PageNotice>
		);
	};
}
