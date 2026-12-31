/**
 * The quick check, which a phone keeps behind a button: waiting for an address, and holding the
 * one it just checked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";

import StoryIntl from "~/app/test/story-intl";
import { QUICK_PING_FORM_ID, QuickPingForm } from "~/resources/components/quick-ping-form";

/** The form beside the button that opens it on a phone. */
function Bar(handle: Handle<{ url?: string }>) {
	return () => (
		<StoryIntl>
			<Button
				variant="ghost"
				commandfor={QUICK_PING_FORM_ID}
				command="toggle-popover"
				data-story-press=""
			>
				Quick check
			</Button>
			<QuickPingForm
				action="/run-ping"
				label="URL to check"
				placeholder="https://example.com"
				description="Checks an address once, without creating a monitor."
				submit="Check"
				url={handle.props.url}
			/>
		</StoryIntl>
	);
}

export default {
	empty: () => <Bar />,
	afterACheck: () => <Bar url="https://acme.example.com/pricing" />,
} satisfies Stories;
