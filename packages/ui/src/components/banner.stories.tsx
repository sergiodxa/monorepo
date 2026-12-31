/**
 * The banner across the top of a page: a billing warning with its fix, a notice people can dismiss,
 * a failing integration and good news.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryPage } from "../test/story-page.js";

import { Banner } from "./banner.js";
import { Button } from "./button.js";

export default {
	billingWarning: () => (
		<StoryPage>
			<Banner color="warning" aria-label="Billing">
				<Banner.Icon />
				<Banner.Message>
					Your card ending 4242 was declined. Update it to keep 48 monitors running.
				</Banner.Message>
				<Banner.Action>
					<Button size="sm">Update Payment Method</Button>
				</Banner.Action>
			</Banner>
		</StoryPage>
	),
	dismissible: () => (
		<StoryPage>
			<Banner aria-label="Maintenance">
				<Banner.Icon />
				<Banner.Message>Checks pause for 10 minutes on Sunday at 02:00 UTC.</Banner.Message>
				<Banner.Dismiss action="/banners/dismiss" closeLabel="Dismiss">
					<input type="hidden" name="id" value="maintenance-nov" />
				</Banner.Dismiss>
			</Banner>
		</StoryPage>
	),
	failingIntegration: () => (
		<StoryPage>
			<Banner color="danger" aria-label="Integrations">
				<Banner.Icon />
				<Banner.Message>
					Slack stopped accepting alerts 2 hours ago. Down alerts go to email until you reconnect
					it.
				</Banner.Message>
				<Banner.Action>
					<Button size="sm" variant="outline">
						Reconnect Slack
					</Button>
				</Banner.Action>
			</Banner>
		</StoryPage>
	),
	success: () => (
		<StoryPage>
			<Banner color="success" aria-label="Incident">
				<Banner.Icon />
				<Banner.Message>Checkout is back. The outage lasted 18 minutes.</Banner.Message>
			</Banner>
		</StoryPage>
	),
} satisfies Stories;
