/**
 * The OpenID Connect Front-Channel Logout 1.0 page: one hidden iframe per relying party
 * that registered a front-channel logout URI, given a moment to load before the browser
 * moves on to the post-logout destination.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { hidden } from "@sdxc/u/layout";
import { Link } from "@sdxc/ui";

import DocumentLayout from "~/resources/layouts/document";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

/**
 * Seconds the iframes are given to reach their relying parties before the browser
 * navigates away. This fixed deadline keeps the person's own logout moving even when
 * somebody else's server is slow.
 */
const REDIRECT_DELAY_SECONDS = 2;

namespace LogoutFrontchannelView {
	export interface Setup {
		/** The request's document assets. */
		assets: DocumentAssets;
		/** Document title, translated by the caller. */
		documentTitle: string;
		/** Heading saying the sign-out is under way. */
		title: string;
		/** Sentence explaining that other applications are being signed out of. */
		signingOut: string;
		/** Label of the manual link shown as the no-refresh fallback. */
		continueLabel: string;
		/** One entry per relying party to notify, already built by the caller. */
		urls: Array<{ clientId: string; url: string }>;
		/** Where the browser goes once the iframes have had their moment. */
		redirectUri: string;
	}
}

/**
 * Renders the hidden logout iframes and the meta-refresh that follows them. Firing
 * each iframe's fetch is enough to sign its relying party out; `clientRuntime={false}`
 * keeps this page's zero-JavaScript contract.
 */
export default function LogoutFrontchannelView(handle: Handle<LogoutFrontchannelView.Setup>) {
	return () => {
		let { assets, documentTitle, title, signingOut, continueLabel, urls, redirectUri } =
			handle.props;

		return (
			<DocumentLayout
				assets={assets}
				title={documentTitle}
				clientRuntime={false}
				head={<meta httpEquiv="refresh" content={`${REDIRECT_DELAY_SECONDS};url=${redirectUri}`} />}
			>
				<FlowLayout title={title} description={signingOut}>
					<noscript>
						<FlowFooter>
							<Link href={redirectUri}>{continueLabel}</Link>
						</FlowFooter>
					</noscript>
				</FlowLayout>

				<div mix={[hidden()]}>
					{urls.map((entry) => (
						<iframe
							key={entry.clientId}
							src={entry.url}
							title={entry.clientId}
							sandbox="allow-scripts allow-same-origin"
						/>
					))}
				</div>
			</DocumentLayout>
		);
	};
}
