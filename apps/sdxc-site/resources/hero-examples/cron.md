```typescript {% title="app/services/heartbeats.ts" %}
import { Schedule } from "@sdxc/cron";
import { isFailure } from "@sdxc/result";

interface Heartbeat {
	cron: string;
	timeZone: string;
	lastPingAt: Date;
}

export function heartbeatStatus(heartbeat: Heartbeat, now: Date) {
	let schedule = Schedule.parse(heartbeat.cron);
	if (isFailure(schedule)) return { status: "invalid" };

	let options = { timeZone: heartbeat.timeZone, grace: "5 minutes", now };
	let late = schedule.data.isDue(heartbeat.lastPingAt, options);
	if (late) return { status: "late" };

	let nextPing = schedule.data.next({ from: now, timeZone: heartbeat.timeZone });
	return { status: "up", nextPing };
}
```
