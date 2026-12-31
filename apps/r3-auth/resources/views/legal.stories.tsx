/**
 * The legal documents this app ships, read from the files their pages read. The privacy policy has
 * both of its checks in it, as it does while they are on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { unwrap } from "@sdxc/result";

import { parseLegalDocument } from "~/app/services/legal-document";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import botCheck from "~/resources/content/legal/bot-check.md?raw";
import pictureCheck from "~/resources/content/legal/picture-check.md?raw";
import privacySource from "~/resources/content/legal/privacy.md?raw";
import termsSource from "~/resources/content/legal/terms.md?raw";
import LegalView from "~/resources/views/legal";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** The policy with every check written in. */
const PRIVACY_SOURCE = privacySource
	.replace("{picture check}", pictureCheck)
	.replace("{bot check}", botCheck);

/** One document with a link to the other. */
function LegalPage(handle: Handle<{ source: string; link: { label: string; href: string } }>) {
	let { title, body } = unwrap(parseLegalDocument(handle.props.source));

	return () => (
		<StoryPage>
			<LegalView title={title} body={body} links={[handle.props.link]} />
		</StoryPage>
	);
}

export default {
	terms: () => (
		<LegalPage
			source={termsSource}
			link={{ label: t("legal.privacy"), href: routes.legal.privacy.href() }}
		/>
	),
	privacy: () => (
		<LegalPage
			source={PRIVACY_SOURCE}
			link={{ label: t("legal.terms"), href: routes.legal.terms.href() }}
		/>
	),
} satisfies Stories;
