/**
 * Stories for what a guide's Markdown draws as: alerts, code, a numbered procedure with a
 * screen, a table and questions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Typeset } from "@sdxc/ui";

import { Guide, PublicPart } from "~/app/test/stories-public";

const ALERTS = `> [!NOTE]
> Every check runs from the one region you pick.

> [!TIP]
> Point the monitor at a route that also reads your database.

> [!IMPORTANT]
> An alert needs a verified recipient before it can send.

> [!WARNING]
> Pausing a monitor also pauses its alerts.

> [!CAUTION]
> Deleting a monitor deletes its history.
`;

const CODE = `Ping the job's address when it ends:

\`\`\`bash
curl -fsS https://uptime.sergiodxa.com/ping/nightly-backup
\`\`\`

\`\`\`js {% title="monitors.js" %}
let response = await fetch("https://uptime.sergiodxa.com/api/v1/monitors", {
	headers: { Authorization: "Bearer " + process.env.UPTIME_API_KEY },
});
\`\`\`

\`\`\`json
{ "status": "up", "responseTimeMs": 184 }
\`\`\`
`;

const PROCEDURE = `<steps>
<step id="create-the-monitor" title="Create the monitor">

1. Open <ui>HTTP Monitors</ui> in the sidebar and click <ui>Create Monitor</ui>.
2. Fill in <ui>URL to Monitor</ui> with the full address, starting with \`https://\`.

</step>
<step id="check-it-works" title="Check it works">

Click <ui>Run Monitor</ui> and wait for the result.

</step>
</steps>

<mockup area="monitor" caption="A monitor's page after its first checks" />
`;

const QUESTIONS = `| Status | What it means |
| --- | --- |
| Up | The URL answered with the status you expect |
| Degraded | It answered, in 5 seconds or more |
| Down | It did not answer, or answered with another status |

<faq>
<question title="Can I check a page behind a login?">

Yes, with a [flow monitor](/docs/guides/check-a-sign-in-flow).

</question>
</faq>
`;

export default {
	Alerts: () => (
		<PublicPart>
			{" "}
			<Typeset>
				<Guide source={ALERTS} />
			</Typeset>
		</PublicPart>
	),
	Code: () => (
		<PublicPart>
			{" "}
			<Typeset>
				<Guide source={CODE} />
			</Typeset>
		</PublicPart>
	),
	Procedure: () => (
		<PublicPart>
			{" "}
			<Typeset>
				<Guide source={PROCEDURE} />
			</Typeset>
		</PublicPart>
	),
	"Questions and table": () => (
		<PublicPart>
			{" "}
			<Typeset>
				<Guide source={QUESTIONS} />
			</Typeset>
		</PublicPart>
	),
} satisfies Stories;
