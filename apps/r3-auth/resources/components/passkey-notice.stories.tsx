/**
 * Why a passkey was refused, as the sign-in page shows it. It stays off the page until there is a
 * reason, so this is its one state on screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import PasskeyNotice from "~/resources/components/passkey-notice";

export default {
	refused: () => (
		<div mix={maxIs("24rem")}>
			<PasskeyNotice error={STORY_CONTEXT.intl.t("authorize.errors.passkeyRefused")} />
		</div>
	),
} satisfies Stories;
