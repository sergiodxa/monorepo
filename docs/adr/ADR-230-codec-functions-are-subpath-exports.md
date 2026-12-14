# ADR-230: A Codec's Functions Are Subpath Exports; the Root Exports the Codec

## Status

**Accepted** - 2026-12-14

## Background

`@sdxc/png`, `@sdxc/jpeg` and `@sdxc/webp` each export the codec object (`png`, `jpeg`, `webp`,
the [ADR-225](./ADR-225-image-codec-contract.md) contract) and, from the same entry point, the
functions it holds: `decode`, `encode`, `probe`, `sniff`. That is two ways to reach one function
from one module. The separate functions exist for callers that need only one of them, yet the
module they come from also builds the codec object, which references every function, so a
caller that only decodes still loads the module graph of the encoder.

## Decision

The root entry point of each codec package exports the codec object and its type namespace
(`PNG`, `JPEG`, `WebP`) and nothing else. Each function is its own subpath, holding only that
function and the modules it needs:

| Entry point            | Exports                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `@sdxc/<codec>`        | `png` / `jpeg` / `webp`, and the `PNG` / `JPEG` / `WebP` types |
| `@sdxc/<codec>/decode` | `decode`                                                       |
| `@sdxc/<codec>/encode` | `encode`                                                       |
| `@sdxc/<codec>/probe`  | `probe`                                                        |
| `@sdxc/<codec>/sniff`  | `sniff`                                                        |

```ts
import { png } from "@sdxc/png";
import { decode } from "@sdxc/jpeg/decode";

let photo = decode(response.body);
return new Response(png.encode(photo).stream());
```

A subpath module never imports the codec object, so `@sdxc/jpeg/decode` ships no encoder and
`@sdxc/webp/decode` none of the lossy or lossless encoders. A test asserts this for each codec by
bundling each subpath and checking it leaves out the other functions' modules.

The change is breaking with no aliases: every caller in the repository moves in the same change,
and each package's commit lists the import to rewrite.

## Consequences

- One way to reach each function: the codec object when the format is chosen at run time or
  handed to `@sdxc/image`'s registry, a subpath when the code needs one function of one format.
- Decode-only consumers (pdf embedding, social cards that read downloads) load less code.
- Each new codec package follows the same layout.
