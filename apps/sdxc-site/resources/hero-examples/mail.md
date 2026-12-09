```tsx {% title="app/http/controllers/invites/create.tsx" %}
import { Email } from "@sdxc/mail";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { createInvite } from "~/app/services/invites";
import routes from "~/routes/web";

export default createAction(routes.invites.create, async (ctx) => {
	let invite = await createInvite(ctx);
	let sent = await ctx.email.send({
		to: { email: invite.email },
		subject: `Join ${invite.team} on Acme`,
		body: () => (
			<Email.Layout title={invite.team}>
				<Email.Text>You have been invited to {invite.team}.</Email.Text>
				<Email.Button href={invite.url}>Accept invite</Email.Button>
			</Email.Layout>
		),
	});
	if (isFailure(sent)) ctx.log.fail(sent.error);
	return new Response(null, { status: 204 });
});
```
