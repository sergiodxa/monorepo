# ADR-244: `@sdxc/pixel-art` Draws Palette Bitmaps, and Its JSON Carries Pixels

## Status

**Accepted** - 2026-12-30

## Context

- The games draw their pixel art in code, each with its own helpers for text grids, palettes,
  outlines and packing.
- `@sdxc/raster` is antialiased, with float storage. It suits text and curves, and would soften
  drawings where each pixel is chosen.
- A game wants new art from the server without rebuilding its client.

## Decision

1. `@sdxc/pixel-art` has the classes `Bitmap`, `Sprite`, `Sheet`, `Autotile` and `Font`, each with an
   entry point. It is one package, since the others are only ways to use bitmaps.
2. A `Bitmap` keeps two bytes for each pixel: the number of a color name. Colors are named, never
   letters; `Bitmap.parse` takes letters through a `keys` map for art written as text.
3. `palettes.default` names every color. Other palettes hold only what they change, and
   `recolor` always completes from `default`.
4. Drawing changes the bitmap and returns it. A transformation returns a new one, and keeps the
   anchor over the same part of the drawing.
5. Only operations that keep pixels whole exist: quarter turns and whole scales.
6. `toJSON` stores finished pixels in Base64 with every palette, not the calls that drew them. A
   reader needs none of the drawing code, and a file cannot run anything. It has a `version`.
7. Drawing mistakes throw a `RangeError`, since they are bugs in the code. Reading JSON returns a
   `Result`, since a file comes from outside, and is limited in pixels before memory is taken.
8. `toImage()` answers an `@sdxc/image` `Image`, so every codec and `@sdxc/raster` take it. Raster
   gains `sampling: "nearest"` to enlarge one.
9. The format is public: its JSON Schema ships in the package and is served at its `$id`,
   `https://sdxc.dev/schemas/pixel-art/v1.json`, so another library can read and write it. The schema
   is written by hand, and a test compares its answers with those of `fromJSON`.
10. Each version of the format has its own URL and its own file in the package. A URL never changes
    to another version. The version goes up only when a valid file would stop being valid, so a new
    optional field updates the current one. The other schemas on sdxc.dev follow the same rule.
11. The file lists its color names in `colors`, and pixels point into that list. JSON objects have no
    order in many languages, so the keys of a palette cannot number the colors.
12. Nothing is ignored in silence. A coordinate that is not a number, a part of a pixel in `set`,
    `get` or `fill`, and an anchor that is not finite throw. `Bitmap.from` returns a `Result`, since
    an image comes from outside.
13. The palettes, keys and colors a bitmap reads are frozen, and so are the frames of a sprite. A
    frozen bitmap refuses drawing, as any frozen object refuses writing.
14. Methods that draw change the bitmap, `outline` and `paint` among them. Only those that move
    pixels or change colors return a new one.
15. `Sheet` puts bitmaps and the frames of sprites in one image, and `region` says where each one is.
    It chooses the places itself and stores equal drawings once. Both games had written this. A
    frame is found by its bitmap, since `frameAt` always answers the same object for it.
16. A tilemap stays in each game. It holds the world more than a drawing, and every game here keeps
    it differently: in blocks, in layers with events, or worked out from the shape of a room.
17. The package has everything that works on pixels and is useful for any pixel art, games or not.
    What is not about pixels (cameras, collisions, events) belongs to an engine, and undo and tools
    belong to an editor.
18. `Autotile` knows which tile a place takes from a function that says what joins it, so it needs no
    map of its own. Its tiles come from one patch of three by three, or from a function that draws
    each. `shapeAt` works alone, for a game whose tiles are painted in a worker.
19. A `Font` answers its text as a `Bitmap`, so a text is outlined, recolored and packed like any
    drawing. Letters never shrink to fit; a smaller text takes another font.
20. Choosing the colors of a photo stays in `quantize` of `@sdxc/image`. `Bitmap.from` without
    palettes keeps the colors an image has, and with `dither` it mixes two of the palette in a fixed
    pattern of four by four, which stays still from one frame to the next.
21. `scale` only repeats pixels. Smoothing the steps changes details of one pixel, so another size is
    another drawing.

## Consequences

- `dungeon-builder` draws with the package, and its pictures came out identical.
- `dungeon-game` draws with the package too ([ADR-006](./dungeon-game/ADR-006-drawings-are-bitmaps.md)).
- Colors are read once per object, so changing a `palettes` object after using it throws.
- A bitmap has at most 65,535 colors. Keeping two bytes for every bitmap, and not only for those
  that need them, lets an engine compile its loops for one kind of memory; mixing both was seven
  times slower in JavaScriptCore.
- A file keeps one byte for each pixel up to 255 colors and two past them, so files from before stay
  as they were.
- `dungeon-game` takes the shores of its terrain and the edges of its patches from `Autotile`, and
  every floor came out identical. It keeps writing its few texts on the canvas itself, and serves
  the same letters to the page as a font file.
- Shadows and dissolves stay out until a game needs them.

## Alternatives Considered

- **Numbering the colors by their sorted names.** It adds no field, but every reader has to remember
  to sort, by exactly the same rule.
- **Pixel drawing inside `@sdxc/raster`.** A second storage and a second set of rules in one class.
- **Drawing instructions in the JSON.** Smaller for simple art, but every reader would need every
  drawing rule, and a change to one would change old files.
- **PNG files with an index.** Good for a build step, as `dungeon-builder` does, but the palette is
  lost, and with it `recolor` in the browser.
- **One package for each class.** Two installs for things always used together.
