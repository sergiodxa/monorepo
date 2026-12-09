```typescript {% title="app/services/unread-mail.ts" %}
import { Batch, CAPABILITIES, JMAP } from "@sdxc/jmap";
import { unwrap } from "@sdxc/result";
import { env } from "cloudflare:workers";

const MAIL = new JMAP({
	url: "https://api.fastmail.com/jmap/session",
	token: env.FASTMAIL_TOKEN,
});

export async function unreadMail() {
	let session = unwrap(await MAIL.session());
	let accountId = session.primaryAccounts[CAPABILITIES.mail] ?? "";

	let batch = new Batch();
	let query = batch.call("Email/query", {
		accountId,
		filter: { notKeyword: "$seen" },
	});
	let emails = batch.call("Email/get", { accountId, ids: query.ref("/ids") });

	let response = unwrap(await MAIL.send(batch));
	return unwrap(response.get(emails)).list;
}
```
