```typescript {% title="app/services/sessions.ts" %}
import { toMs, toSeconds } from "@sdxc/duration";
import { env } from "cloudflare:workers";

const SESSION_LIFETIME = "30 days";
const REFRESH_AFTER = "1 day";

interface Session {
	userId: string;
	issuedAt: number;
}

export async function saveSession(id: string, session: Session) {
	await env.SESSIONS.put(id, JSON.stringify(session), {
		expirationTtl: toSeconds(SESSION_LIFETIME),
	});
}

export function needsRefresh(session: Session) {
	return Date.now() - session.issuedAt > toMs(REFRESH_AFTER);
}
```
