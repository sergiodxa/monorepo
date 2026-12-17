/**
 * The one time a client secret is readable: right after it is generated. It pairs the secret
 * with the client id, since an app is configured with both, and each has its own copy
 * control.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Alert, LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";
import { PageNotice } from "~/resources/components/page-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";

namespace SecretReveal {
	export interface Labels {
		/** Says what just happened. */
		title: string;
		/** Says this is the only chance to keep the secret. */
		warning: string;
		id: string;
		secret: string;
		view: string;
		copy: string;
		copied: string;
	}

	export interface Props {
		labels: Labels;
		clientId: string;
		secret: string;
		/** The client's own page. */
		href: string;
	}
}

/** One value an app is configured with, and the control that copies it. */
function Credential(
	handle: Handle<{ label: string; value: string; copy: string; copied: string }>,
) {
	return () => {
		let { label, value, copy, copied } = handle.props;

		return (
			<SettingsSection.Row layout="action">
				<SettingsSection.Label>{label}</SettingsSection.Label>
				<SettingsSection.Help>
					<CodeValue>{value}</CodeValue>
				</SettingsSection.Help>
				<SettingsSection.Control>
					<CopyButton raised value={value} label={copy} copiedLabel={copied} />
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/** Renders the warning, both credentials, and the way on to the client's page. */
export default function SecretReveal(handle: Handle<SecretReveal.Props>) {
	return () => {
		let { labels, clientId, secret, href } = handle.props;

		return (
			<>
				<PageNotice color="warning">
					<Alert.Content>
						<Alert.Title>{labels.title}</Alert.Title>
						<Alert.Description>{labels.warning}</Alert.Description>
					</Alert.Content>
				</PageNotice>

				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card>
						<Credential
							label={labels.id}
							value={clientId}
							copy={labels.copy}
							copied={labels.copied}
						/>
						<Credential
							label={labels.secret}
							value={secret}
							copy={labels.copy}
							copied={labels.copied}
						/>
					</SettingsSection.Card>
				</SettingsSection>

				<div>
					<LinkButton href={href} color="brand">
						{labels.view}
					</LinkButton>
				</div>
			</>
		);
	};
}
