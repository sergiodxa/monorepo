```typescript {% title="database/seed.ts" %}
import { createSample } from "@sdxc/sample";

let sample = createSample({ seed: "dev-seed" });

let users = sample.helpers.multiple(
	() => {
		let person = sample.person.record();
		return {
			name: person.fullName,
			email: person.email,
			title: person.jobTitle,
			company: sample.company.name(),
			bio: sample.lorem.paragraph(),
		};
	},
	{ count: 50 },
);
// the same 50 believable users on every run
```
