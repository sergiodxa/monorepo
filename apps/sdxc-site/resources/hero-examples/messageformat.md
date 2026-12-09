```typescript {% title="app/services/notification-summary.ts" %}
import { MessageFormat } from "@sdxc/messageformat";

const SUMMARY = new MessageFormat(
	"en",
	`.input {$count :number}
.match $count
0   {{You have no notifications}}
one {{You have {$count} notification}}
*   {{You have {$count} notifications}}`,
);

export function notificationSummary(count: number): string {
	return SUMMARY.format({ count });
}

notificationSummary(0); // "You have no notifications"
notificationSummary(1200); // "You have 1,200 notifications"
```
