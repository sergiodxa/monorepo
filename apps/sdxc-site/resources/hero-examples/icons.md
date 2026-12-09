```tsx {% title="resources/components/sidebar.tsx" %}
import type { IconName } from "@sdxc/icons";

import { Icon } from "@sdxc/icons";

const LINKS: { href: string; label: string; icon: IconName }[] = [
	{ href: "/", label: "Home", icon: "house" },
	{ href: "/monitors", label: "Monitors", icon: "activity" },
	{ href: "/settings", label: "Settings", icon: "settings" },
];

export function Sidebar() {
	return () => (
		<nav>
			{LINKS.map((link) => (
				<a key={link.href} href={link.href}>
					<Icon name={link.icon} size={18} />
					{link.label}
				</a>
			))}
		</nav>
	);
}
```
