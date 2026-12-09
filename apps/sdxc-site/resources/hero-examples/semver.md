```typescript {% title="app/services/updates/pick-upgrade.ts" %}
import { compare, satisfies } from "@sdxc/semver";

export function pickUpgrade(installed: string, published: string[]) {
	let compatible = published
		.filter((version) => satisfies(version, ">", installed))
		.filter((version) => satisfies(version, "^", installed))
		.sort(compare);

	return compatible.at(-1) ?? null;
}

pickUpgrade("1.4.2", ["1.4.0", "1.9.0", "1.10.1", "2.0.0", "nightly"]);
// "1.10.1": the newest release in the same major, ordered by precedence
```
