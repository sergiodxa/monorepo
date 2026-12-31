---
title: The pixel art JSON format
description: Every field of the JSON that @sdxc/pixel-art writes, the rules a reader checks, the JSON Schema, and a small reader in Python to start a library in another language.
section:
    title: Images & documents
    order: 8.6
order: 11
lastUpdated: 2026-12-30
outcomes:
    - "What each field of a bitmap and a sprite means"
    - "How to turn the pixels into RGBA"
    - "What to check that the JSON Schema cannot"
---

[`@sdxc/pixel-art`](/pkg/pixel-art) stores drawings as JSON with finished pixels, so any language can
read or write them. This page describes version 1 of the format.

## A bitmap

This is a drawing of 3×2 pixels. Its upper row is transparent and its lower row is green, dark and
green:

```json
{
	"version": 1,
	"width": 3,
	"height": 2,
	"anchor": { "x": 1.5, "y": 2 },
	"colors": ["body", "eye"],
	"palettes": {
		"default": { "body": "#86b43c", "eye": "#1c3a18" },
		"red": { "body": "#e8603c" }
	},
	"pixels": "AAAAAQIB"
}
```

| Field             | Value                                                                               |
| ----------------- | ----------------------------------------------------------------------------------- |
| `version`         | `1`                                                                                 |
| `width`, `height` | Whole numbers over 0                                                                |
| `anchor`          | The point that goes where the drawing is put. It may have decimals or be outside    |
| `colors`          | Every color name of `palettes.default`, each once                                   |
| `palettes`        | CSS colors by name. `default` has every color, the others only the ones they change |
| `pixels`          | Base64 of one byte for each pixel                                                   |

All of them are required. A reader ignores fields it does not know.

## The pixels

`pixels` uses the standard Base64 alphabet, with padding. Decoded, it has exactly `width * height`
bytes: row by row from the top, each row from left to right.

- `0` is a transparent pixel.
- Any other number is the place of a color in `colors`, counted from 1.

In the example, `AAAAAQIB` decodes to `0 0 0 1 2 1`. `body` is 1 and `eye` is 2.

Only the order of `colors` matters. The keys of `palettes` can come in any order, so a Go `map` or a
Postgres `jsonb` column keeps the drawing as it was.

## The palettes

To use a palette other than `default`, start from `default` and replace the colors it names. The
numbers in `pixels` always point to `colors`, whichever palette you use.

- `default` holds up to 255 colors.
- Another palette names only colors that `default` has.

Colors are CSS text, and `@sdxc/pixel-art` keeps them as they were written. A reader needs at least
hex with 3, 4, 6 or 8 digits. When you write a file, use hex so that every reader understands it.

## A sprite

A sprite has the same fields, with `frames` and `animations` instead of `pixels`:

```json
{
	"version": 1,
	"width": 3,
	"height": 1,
	"anchor": { "x": 0, "y": 0 },
	"colors": ["body"],
	"palettes": { "default": { "body": "#86b43c" } },
	"frames": { "stand": "AQAA", "low": "AAEA" },
	"animations": {
		"idle": { "frames": ["stand", "low"], "duration": 400, "loop": true }
	}
}
```

- `frames` has at least one frame. Each is stored like `pixels`, and all share the size, the anchor
  and the palettes.
- `animations` may be empty, but it has to be there.
- `duration` is the milliseconds of each frame, over 0.
- `loop` is `true` when it is left out. An animation that does not loop stays on its last frame.

## Many drawings in one file

A collection is an object of bitmaps, or of sprites, by name. Each one is complete, with its own
`version` and palettes:

```text
{ "slime": { "version": 1, … }, "bat": { "version": 1, … } }
```

Nothing in the file says which kind it holds. The program that asks for it knows.

## Validate it with JSON Schema

The JSON Schema (2020-12) is at `https://sdxc.dev/schemas/pixel-art/v1.json`, and in the package as
`@sdxc/pixel-art/schemas/v1.json`. It accepts a bitmap, a sprite or a collection. To accept only one,
point at its definition:

```json
{ "$ref": "https://sdxc.dev/schemas/pixel-art/v1.json#/$defs/Sprite" }
```

The other definitions are `Bitmap`, `BitmapCollection` and `SpriteCollection`.

The `v1` in the address is the `version` of the files. A change that readers of today could not
understand gets a new version with its own address, and this one stays.

A schema cannot express every rule. A reader also checks that:

- The pixels decode to `width * height` bytes.
- `colors` has the same names as `default`.
- No pixel is greater than the number of `colors`.
- Every color is one it can read.
- The other palettes name only colors of `default`.
- Animations name only frames that exist.

A file from outside can claim any size, so also limit `width * height` before you take memory for it.
`@sdxc/pixel-art` accepts 16,777,216 pixels over all the drawings of a file unless told otherwise.

## Read it in another language

This Python reader turns the pixels of a bitmap or of one frame into RGBA bytes:

```python {% title="pixel_art.py" %}
import base64

MAX_PIXELS = 16_777_216


def rgba(color):
    digits = color.removeprefix("#")
    if len(digits) in (3, 4):
        digits = "".join(digit * 2 for digit in digits)
    return bytes.fromhex(digits.ljust(8, "f"))


def read(drawing, palette="default", frame=None):
    if drawing["version"] != 1:
        raise ValueError("unknown version")
    size = drawing["width"] * drawing["height"]
    if size > MAX_PIXELS:
        raise ValueError("too large")

    default = drawing["palettes"]["default"]
    changes = drawing["palettes"][palette]
    if not changes.keys() <= default.keys():
        raise ValueError("a palette names a color default lacks")
    if sorted(drawing["colors"]) != sorted(default):
        raise ValueError("colors does not match default")
    worn = {**default, **changes}
    colors = [bytes(4)] + [rgba(worn[name]) for name in drawing["colors"]]

    stored = drawing["pixels"] if frame is None else drawing["frames"][frame]
    pixels = base64.b64decode(stored, validate=True)
    if len(pixels) != size or max(pixels) >= len(colors):
        raise ValueError("wrong pixels")
    return b"".join(colors[pixel] for pixel in pixels)
```

It reads hex colors only. Validate the file against the schema first, so that every field is there.

## Where to go next

- [Send game sprites as JSON](/docs/content-and-feeds/game-sprites) — write this file on a server and
  play it in a browser.
- [`@sdxc/pixel-art`](/pkg/pixel-art) — the library that writes and reads it.
