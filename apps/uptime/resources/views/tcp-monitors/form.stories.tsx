/**
 * The fields that describe a new TCP monitor, before anything is typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { STORY_INTL } from "~/app/test/stories";
import FormPage from "~/resources/components/form-page";
import TcpMonitorFormFields from "~/resources/views/tcp-monitors/form";

export default {
	empty: () => (
		<FormPage>
			<form mix={[vstack({ gap: 5, align: "stretch" })]}>
				<TcpMonitorFormFields intl={STORY_INTL} page="createTcpMonitor" />
			</form>
		</FormPage>
	),
} satisfies Stories;
