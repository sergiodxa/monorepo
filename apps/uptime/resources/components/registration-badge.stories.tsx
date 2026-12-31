/**
 * Every status a domain registration is shown with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { flexWrap, hstack } from "@sdxc/u/layout";

import { STORY_INTL } from "~/app/test/stories";
import { registrationStatuses } from "~/database/schema";
import RegistrationBadge from "~/resources/components/registration-badge";

export default {
	everyStatus: () => (
		<div mix={[hstack({ gap: 2 }), flexWrap("wrap")]}>
			{registrationStatuses.map((status) => (
				<RegistrationBadge key={status} status={status} intl={STORY_INTL} />
			))}
		</div>
	),
} satisfies Stories;
