/**
 * The one time a client's secret is shown: right after registering the client.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { secretRevealLabels } from "~/app/http/view-models/client-form";
import { STORY_CONTEXT } from "~/app/test/stories";
import SecretReveal from "~/resources/views/admin/secret-reveal";

const { t } = STORY_CONTEXT.intl;

export default {
	registered: () => (
		<SecretReveal
			labels={secretRevealLabels(STORY_CONTEXT, t("admin.clients.create.success"))}
			clientId="0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55"
			secret="sample-secret-shown-once-3f9a1c"
			href="/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55"
		/>
	),
} satisfies Stories;
