/**
 * Live example for a dismissible `Banner`: news the reader can close. The close button
 * submits a form, so the server records the dismissal and stops rendering the strip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Banner } from "@sdxc/ui/banner";

/** The source the page shows, matching the markup below. */
const CODE = `<Banner aria-label="Maintenance">
	<Banner.Icon />
	<Banner.Message>Checks pause for 10 minutes on Sunday at 02:00 UTC.</Banner.Message>
	<Banner.Dismiss action="/banners/dismiss" closeLabel="Dismiss">
		<input type="hidden" name="id" value="maintenance-nov" />
	</Banner.Dismiss>
</Banner>`;

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "Dismissible",
	code: CODE,
	render: () => (
		<Banner aria-label="Maintenance">
			<Banner.Icon />
			<Banner.Message>Checks pause for 10 minutes on Sunday at 02:00 UTC.</Banner.Message>
			<Banner.Dismiss action="#dismiss" method="get" closeLabel="Dismiss">
				<input type="hidden" name="id" value="maintenance-nov" />
			</Banner.Dismiss>
		</Banner>
	),
};
