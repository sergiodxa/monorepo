```typescript {% title="app/services/accounts/validate-password.ts" %}
import { checkPassword } from "@sdxc/password-policy";
import { isSuccess } from "@sdxc/result";

export async function validatePassword(password: string, email: string) {
	let result = await checkPassword(password, {
		identifiers: [email],
		breached: { userAgent: "example-accounts" },
	});
	if (isSuccess(result)) return null;

	let issue = result.error.issue;
	if (issue.reason === "too-short") {
		return `Use at least ${issue.minLength} characters.`;
	}
	if (issue.reason === "breached") return "This password appeared in a breach.";
	if (issue.reason === "common") return "This password is too common.";
	return "Choose a different password.";
}
```
