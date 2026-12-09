```typescript {% title="app/services/quick-add.ts" %}
import { find, strip, toRRule } from "@sdxc/natural-dates";
import { isFailure, success } from "@sdxc/result";

export function quickAdd(text: string, timeZone: string) {
	let found = find(text, { now: new Date(), timeZone });
	if (isFailure(found)) return found;

	let { matches, date, start, repeat } = found.data;
	return success({
		title: strip(text, matches),
		date,
		start,
		rrule: repeat ? toRRule(repeat) : null,
	});
}

quickAdd("Design sync every other Tuesday at 10am", "Europe/Lisbon");
// title "Design sync", start "10:00", rrule "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU"
```
