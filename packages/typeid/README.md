# @sdxc/typeid

Type-safe TypeID values: a UUID and the prefix that names what it identifies.

A TypeID such as `user_01h455vb4pex5vsknk084sn02q` carries both the resource it points at and
the UUID it stands for. The encoding follows the
[TypeID specification](https://github.com/jetify-com/typeid/tree/main/spec), and values sort the
way their UUIDs sort, so a UUIDv7 id stays time-ordered once it is prefixed.

## Installation

```sh
npm add @sdxc/typeid
```

UUIDs come from [`@sdxc/uuid`](https://www.npmjs.com/package/@sdxc/uuid), which installs
alongside this package.

## Usage

### Create one from a UUID

```typescript
import { TypeID } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v7";

let userId = TypeID.fromUUID("user", generateUUID());

userId.prefix; // "user"
userId.toString(); // "user_01h455vb4pex5vsknk084sn02q"
userId.toUUID(); // "01890a5d-ac96-774b-bcce-b302099a8057"
```

The prefix is a literal type, so `userId` is a `TypeID<"user">` and a function asking for one
rejects a `TypeID<"post">`.

### Parse one back

```typescript
import { TypeID } from "@sdxc/typeid";

let userId = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q", "user");

userId.suffix; // "01h455vb4pex5vsknk084sn02q"
userId.toUUID(); // "01890a5d-ac96-774b-bcce-b302099a8057"
```

The second argument is the prefix you expect; a `post_` id passed here throws a
`PrefixMismatchError`.

### Check a string without catching

```typescript
import { TypeID } from "@sdxc/typeid";

TypeID.isValid("user_01h455vb4pex5vsknk084sn02q", "user"); // true
TypeID.isValid("user_01h455vb4pex5vsknk084sn02q", "org"); // false
TypeID.isValid("user_nope"); // false
```

### Tell the failures apart

```typescript
import { TypeID } from "@sdxc/typeid";
import { PrefixMismatchError, TypeIdError } from "@sdxc/typeid/errors";

try {
	TypeID.fromString(input, "user");
} catch (error) {
	if (error instanceof PrefixMismatchError) {
		// a valid id for another resource
	} else if (error instanceof TypeIdError) {
		// a malformed id
	}
}
```

## Command line

`sdxc-typeid` generates, reads and encodes TypeIDs. `--help` on any command lists every flag.

```sh
sdxc pkg typeid new user              # user_01h455vb4pex5vsknk084sn02q, backed by a UUIDv7
sdxc pkg typeid new session -n 5      # five ids, one per line, in the order they sort
sdxc pkg typeid parse user_01h455vb4pex5vsknk084sn02q --json
sdxc pkg typeid encode user 01890a5d-ac96-774b-bcce-b302099a8057
```

`sdxc pkg typeid` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/typeid -p @sdxc/cli -p @remix-run/data-schema sdxc-typeid --help`.

`parse` prints the prefix, suffix, UUID and, for a UUIDv7, the creation time; it exits 1 with the reason when the TypeID is invalid. A prefix or UUID that breaks the rules exits 2.

## API

### `TypeID.fromUUID(prefix: prefix, uuid: UUID): TypeID<prefix>`

Encodes a UUID under a prefix. `UUID` is the validated string type from `@sdxc/uuid`.

### `TypeID.fromString(value: string, prefix?: prefix): TypeID<prefix>`

Parses a TypeID string and throws a `TypeIdError` subclass on any value that breaks the format;
passing `prefix` also requires the parsed prefix to match it. The format:

- A prefix is lowercase ASCII letters and underscores, at most 63 characters, starting and ending
  with a letter.
- The last underscore is the separator, so `user_profile_01h455vb4pex5vsknk084sn02q` has the
  prefix `user_profile`.
- The suffix is exactly 26 characters of Crockford Base32 (`0123456789abcdefghjkmnpqrstvwxyz`)
  that decode to at most 128 bits.
- A bare 26-character suffix parses with an empty prefix.

### `TypeID.isValid(value: string, prefix?: prefix): boolean`

The same checks as `fromString`, answered as a boolean.

### `new TypeID(prefix: prefix, suffix: Base32)`

Pairs a prefix with the suffix of an existing TypeID, which rebinds that id to another prefix.
Throws `InvalidPrefixError` for a prefix that breaks the rules.

### `typeId.prefix` and `typeId.suffix`

The prefix, typed as the literal it was created with, and the 26-character Base32 suffix.

### `typeId.toUUID(): UUID`

Decodes the suffix back to the canonical UUID string.

### `typeId.toDate(): Date | null`

The creation time a UUIDv7 suffix carries, to the millisecond; `null` for any other UUID version.

### `typeId.toString(): string`

The canonical `prefix_suffix` string; a value with an empty prefix serializes to the suffix
alone.

### `typeid(prefix: prefix): (uuid: UUID) => TypeID<prefix>`

Binds a prefix once and returns a function that encodes UUIDs under it.

### Errors from `./errors`

Every class extends `TypeIdError`, so one `instanceof` check covers the package.

| Class                         | Thrown when                                                             |
| ----------------------------- | ----------------------------------------------------------------------- |
| `InvalidPrefixError`          | A prefix breaks the prefix rules                                        |
| `PrefixMismatchError`         | The parsed prefix differs from the expected one; the message names both |
| `EmptyPrefixError`            | A separator has nothing before it, as in `_01h455vb4pex5vsknk084sn02q`  |
| `MissingSeparatorError`       | A value is longer than a bare suffix and has no separator               |
| `InvalidSuffixLengthError`    | A suffix is not 26 characters                                           |
| `InvalidBase32CharacterError` | A suffix contains a character outside the Base32 alphabet               |
| `InvalidBase32StringError`    | A suffix decodes past 128 bits                                          |

A malformed UUID handed to `fromUUID` throws the error classes of `@sdxc/uuid`.

## Pattern: Parse At The Boundary

Convert the path segment into a `TypeID` where the request arrives, so everything deeper receives
an id whose prefix is already checked and an id for another resource answers `404`.

```typescript
import { TypeID } from "@sdxc/typeid";

export async function handleUser(request: Request) {
	let segment = new URL(request.url).pathname.split("/").at(-1) ?? "";

	if (!TypeID.isValid(segment, "user")) {
		return new Response("Not found", { status: 404 });
	}

	let user = await findUser(TypeID.fromString(segment, "user").toUUID());
	return Response.json(user);
}
```

## Pattern: One Factory Per Resource

A module of prefix-bound factories keeps every prefix string in one file, and each factory
returns its own type.

```typescript
import type { TypeID } from "@sdxc/typeid";

import { typeid } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v7";

export let createUserId = typeid("user");
export let createSessionId = typeid("session");

function revokeSessions(userId: TypeID<"user">) {
	// ...
}

revokeSessions(createUserId(generateUUID())); // compiles
revokeSessions(createSessionId(generateUUID())); // type error
```

## Pattern: Store UUIDs, Serve TypeIDs

The database keeps a native UUID column; the prefix is applied on the way out and stripped on the
way in, and the round trip returns the same UUID.

```typescript
import type { UUID } from "@sdxc/uuid";

import { TypeID } from "@sdxc/typeid";

interface UserRow {
	id: UUID;
	email: string;
}

function serialize(user: UserRow) {
	return { id: TypeID.fromUUID("user", user.id).toString(), email: user.email };
}

function deserialize(id: string): UUID {
	return TypeID.fromString(id, "user").toUUID();
}
```

## Pattern: One UUID Under Several Prefixes

The constructor moves an existing id to another prefix while keeping its UUID, for a record that
is exposed as more than one kind of resource.

```typescript
import { TypeID } from "@sdxc/typeid";

let userId = TypeID.fromString("user_01h455vb4pex5vsknk084sn02q", "user");
let authorId = new TypeID("author", userId.suffix);

authorId.toString(); // "author_01h455vb4pex5vsknk084sn02q"
authorId.toUUID() === userId.toUUID(); // true
```

## Performance

Each row times 10,000 calls with a `user` prefix against typeid-js and uniku, the packages
people install for TypeIDs:

- **generate**: a new UUIDv7-backed id as a string, with `TypeID.fromUUID(prefix,
  generateUUID()).toString()`, typeid-js's `typeid(prefix).toString()` and uniku's
  `typeid(prefix)`.
- **parse**: read a well-formed id, enforcing the prefix, with `TypeID.fromString`, typeid-js's
  `TypeID.fromString` and uniku's `typeid.suffix`.
- **validate** and **reject**: answer whether a string is a `user` id, over well-formed ids and
  over malformed ones (a short suffix, a character outside the alphabet, a first character past
  `7`, an uppercase suffix, an invalid prefix), with `TypeID.isValid`, uniku's `typeid.isValid`
  and a `try`/`catch` around typeid-js's `TypeID.fromString`, which offers no boolean check.
- **TypeID to UUID** and **UUID to TypeID**: convert between an id and the UUID a database
  stores, half v7 and half v4.
- **sort**: order parsed ids by their string form. uniku keeps ids as plain strings, so sorting
  them times `Array.prototype.sort` alone and its column is left empty.

uniku checks no expected prefix, so its rows compare the prefix with `startsWith`. A row that produces strings
reads one character of each string a library returns, as writing it to a response or a database
does, so a string built as a rope pays for joining its pieces inside its own row. Every input
gets the same answer from all three libraries.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5               | @sdxc/typeid | typeid-js 1.2.0 | uniku 0.10.0 |
| ----------------------- | -----------: | --------------: | -----------: |
| generate 10,000         |    1.2 (1.3) |       2.3 (2.4) |    1.5 (1.7) |
| parse 10,000            |  0.41 (0.52) |       2.1 (2.1) |  0.67 (0.80) |
| validate 10,000         |  0.30 (0.31) |       2.1 (2.2) |  0.69 (0.81) |
| reject 10,000 malformed |  0.14 (0.15) |       3.1 (3.2) |    4.0 (4.1) |
| TypeID to UUID 10,000   |   0.92 (1.0) |       3.4 (3.6) |    1.6 (1.7) |
| UUID to TypeID 10,000   |  0.65 (0.79) |       3.0 (3.1) |    2.3 (2.4) |
| sort 10,000             |    1.8 (1.9) |       5.7 (6.0) |              |

| Node 26.15.0            | @sdxc/typeid | typeid-js 1.2.0 | uniku 0.10.0 |
| ----------------------- | -----------: | --------------: | -----------: |
| generate 10,000         |    2.0 (2.1) |       5.1 (5.2) |    2.2 (2.3) |
| parse 10,000            |  0.59 (0.66) |       3.3 (3.3) |    1.1 (1.2) |
| validate 10,000         |  0.58 (0.59) |       3.3 (3.4) |    1.1 (1.1) |
| reject 10,000 malformed |  0.28 (0.29) |     14.1 (14.2) |  15.4 (15.5) |
| TypeID to UUID 10,000   |    1.1 (1.2) |       6.0 (6.1) |    2.0 (2.1) |
| UUID to TypeID 10,000   |  0.85 (0.89) |       6.0 (6.1) |    2.7 (2.8) |
| sort 10,000             |    1.9 (1.9) |       8.4 (9.5) |              |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/typeid": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
