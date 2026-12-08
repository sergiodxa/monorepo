---
title: Make a policy
description: Add a resource's create, read, update and delete abilities to the app's catalog and grant them in its policy with sdxc make policy, with the test that decides them.
section:
    title: Generate files
    order: 2.5
order: 12
lastUpdated: 2026-10-25
outcomes:
    - "How `make policy` adds a resource's abilities to the catalog"
    - "Who the generated grants let read and change the resource"
    - "How to narrow the grants and test them"
---

An app's authorization lives in two files: `app/policies/abilities.ts`, the catalog of everything
a visitor can do, and `app/policies/policy.ts`, which grants those abilities to roles. Both use
[`@sdxc/authz`](/pkg/authz), and every page, endpoint, tool and job checks the same abilities
through them. `sdxc make policy` adds one resource to both:

```bash
sdxc make policy post
```

```text
Wrote app/policies/post.test.ts
Edited app/policies/abilities.ts
Edited app/policies/policy.ts
```

Run it whenever you add a resource that needs rules about who reads and who changes it: posts,
invoices, team members. [`sdxc scaffold`](/pkg/kit/guides/scaffold-a-resource) runs it for you.

## Flags

| Flag                  | Default      | What it does                                  |
| --------------------- | ------------ | --------------------------------------------- |
| `--test`, `--no-test` | `make.tests` | write the test, or skip it                    |
| `--dry-run`           |              | print the test and both edits, change nothing |
| `--force`             |              | write the test again when it exists           |

## What it edits

The catalog gains the resource's four abilities. `read`, `update` and `delete` are checked
against a record, typed by the model's row when `app/models/post.ts` exports `PostRow` and by
`{ id: string }` otherwise; a refused `read` answers as not found, so a hidden post looks exactly
like a missing one:

```typescript {% title="app/policies/abilities.ts" %}
import type { PostRow } from "~/app/models/post";

import { abilities, ability, context } from "@sdxc/authz";

export default abilities({
	post: {
		create: ability(),
		read: ability({
			context: context<{ post: PostRow }>("post"),
			deniedAs: "notFound",
		}),
		update: ability({ context: context<{ post: PostRow }>("post") }),
		delete: ability({ context: context<{ post: PostRow }>("post") }),
	},
});
```

The policy grants the read to everyone and the writes to members:

```typescript {% title="app/policies/policy.ts" %}
const policy = definePolicy(abilities, {
	facts: { actor: fact<Actor>({ optional: true }) },
	everyone: [allow("post.read", { id: "post-read" })],
	roles: {
		member: [
			allow(["post.create", "post.update", "post.delete"], {
				id: "post-write",
			}),
		],
	},
});
```

A visitor is a `member` once the session holds them: the app template's
`app/http/middleware/access.ts` binds `member` and the `actor` fact for a session where
`ctx.session.set("actor", { id })` ran, and a guest otherwise.

A resource the catalog already declares keeps its abilities and grants; `--force` writes only its
test again.

## The test

The test decides every ability for a guest and a member with `testAccess` from
`@sdxc/authz/testing`, and checks that a guest is refused each write:

```typescript {% title="app/policies/post.test.ts" %}
import type { ContextOf } from "@sdxc/authz";

import { testAccess } from "@sdxc/authz/testing";
import { describe, expect, test } from "vitest";

import abilities from "~/app/policies/abilities";
import policy from "~/app/policies/policy";

const RECORD = { id: "1" } as ContextOf<typeof abilities.post.read>["post"];

describe("post", () => {
	test("lets a guest read one", () => {
		let guest = testAccess(policy, { roles: [] });

		expect(guest.can(abilities.post.read, { post: RECORD })).toBe(true);
	});

	test("lets a member create, update and delete one", () => {
		let member = testAccess(policy, {
			roles: ["member"],
			facts: { actor: { id: "1" } },
		});

		expect(member.can(abilities.post.create)).toBe(true);
		expect(member.can(abilities.post.update, { post: RECORD })).toBe(true);
		expect(member.can(abilities.post.delete, { post: RECORD })).toBe(true);
	});

	test("refuses a guest every write", () => {
		let guest = testAccess(policy, { roles: [] });

		expect(guest.check(abilities.post.create)).toMatchObject({ allowed: false });
		expect(guest.check(abilities.post.update, { post: RECORD })).toMatchObject({
			allowed: false,
		});
		expect(guest.check(abilities.post.delete, { post: RECORD })).toMatchObject({
			allowed: false,
		});
	});
});
```

```bash
bun run test app/policies/post.test.ts
```

## Fill it in

Narrow a grant with a condition. Letting members change only their own posts reads the record
and the actor:

```typescript {% title="app/policies/policy.ts" %}
const policy = definePolicy(abilities, {
	facts: { actor: fact<Actor>({ optional: true }) },
	conditions: {
		author: {
			op: "all",
			of: [
				{ op: "exists", field: "actor" },
				{ op: "eq", field: "post.author_id", path: "actor.id" },
			],
		},
	},
	everyone: [allow("post.read", { id: "post-read" })],
	roles: {
		member: [
			allow("post.create", { id: "post-create" }),
			allow(["post.update", "post.delete"], {
				id: "post-own",
				when: { op: "condition", name: "author" },
			}),
		],
	},
});
```

Check the abilities where the traffic arrives. A handler reads `ctx.access`, bound by the page
and API middleware with every ability loaded, so a check is synchronous:

```typescript {% title="app/http/controllers/posts/show.tsx" %}
let row = await ctx.models.post.find(ctx.params.id);
if (row === null || !ctx.access.can(abilities.post.read, { post: row })) {
	return new Response(null, { status: 404 });
}
```

Add a test case for each condition, and give the record the fields it reads.
[Authorization](/docs/identity-and-security/authorization) covers roles, guards and scopes.

## Where to go next

- [Scaffold a resource](/pkg/kit/guides/scaffold-a-resource) — pages, tools and tests that check these
  abilities, written together.
- [Make a controller](/pkg/kit/guides/make-controller) — `--resource` checks these abilities in a new controller.
- [Generate files](/pkg/kit/guides/generate-files) — the flags, configuration and stubs every kind
  shares.
