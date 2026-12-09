```tsx {% title="resources/components/published-at.tsx" %}
import type { Handle } from "remix/component";

import { formatDateTime, formatRelative } from "@sdxc/dates";

interface PublishedAtProps {
	date: Date;
	locale: string;
	timeZone: string;
}

export function PublishedAt(handle: Handle<PublishedAtProps>) {
	return () => {
		let { date, locale, timeZone } = handle.props;
		let full = formatDateTime(date, { locale, timeZone });
		return (
			<time dateTime={date.toISOString()} title={full}>
				{formatRelative(date, { locale })}
			</time>
		);
	};
}
```
