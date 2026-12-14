# @sdxc/csv

Read and write RFC 4180 CSV, with a streaming writer and formula neutralization.

`parse` reads text into records, `stringify` writes rows as one string, and `streamify` writes
them as a UTF-8 byte stream. A namespace import reads `CSV.parse(...)` like
[`JSON.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse),
and every function returns a `Result` where `JSON` would throw.

## Installation

```sh
npm add @sdxc/csv
```

Results come from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs
alongside it and provides `unwrap` and `isFailure`.

## Usage

### Write and read back

```typescript
import * as CSV from "@sdxc/csv";
import { unwrap } from "@sdxc/result";

let text = unwrap(CSV.stringify([{ name: "Ana", city: "Málaga" }]));
// "name,city\r\nAna,Málaga\r\n"

let rows = unwrap(CSV.parse(text)).rows;
// [{ name: "Ana", city: "Málaga" }]
```

### Read an upload

```typescript
import { parse } from "@sdxc/csv";
import { isFailure } from "@sdxc/result";

let parsed = parse(await file.text());
if (isFailure(parsed)) {
	return new Response(parsed.error.message, { status: 400 }); // "Expected 3 fields, found 2 at line 12"
}

parsed.data.rows; // Record<string, string>[]
parsed.data.warnings; // [{ line, message }]
```

Every field reads as a string: CSV has no numbers, dates or nulls, so your own code types the rows.

### Choose columns and write typed cells

```typescript
import { stringify } from "@sdxc/csv";

let result = stringify(
	[{ id: 1n, createdAt: new Date("2026-10-12T09:30:00Z"), total: 19.5, note: null }],
	{
		columns: [
			{ key: "id", header: "Order" },
			{ key: "createdAt", header: "Created (UTC)" },
			{ key: "total" },
			{ key: "note" },
		],
	},
);
// "Order,Created (UTC),total,note\r\n1,2026-10-12T09:30:00.000Z,19.5,\r\n"
```

`columns` sets the order and header text; without it the first row's keys are the columns.

### Stream a download

```typescript
import { streamify } from "@sdxc/csv";

let body = streamify(rows, { columns: [{ key: "date" }, { key: "visits" }] });

return new Response(body, {
	headers: {
		"Content-Type": "text/csv; charset=utf-8",
		"Content-Disposition": 'attachment; filename="visits.csv"',
	},
});
```

## API

### `parse(source: string, options?: ParseOptions)`

Returns `Result<Parsed<Record<string, string>>, CSVParseError>`, or `Parsed<string[]>` with
`header: false`. Records may end in CRLF, LF or CR; a leading BOM is dropped, blank lines are
skipped, and a bare `"` inside an unquoted field is kept and reported in `warnings`.

- `delimiter`: `","` (default), `";"` or `"\t"`
- `header`: read the first record as keys (default `true`)

### `stringify(rows, options?: StringifyOptions)`

Writes objects under a header record, or arrays of cells as bare records, and returns
`Result<string, CSVStringifyError>`. Fields holding the delimiter, a quote, a line break or edge
spaces are quoted, and every record ends in CRLF.

- `columns`: `{ key, header? }[]`, the order and header text; the first row's keys otherwise
- `header`: write the header record (default `true`)
- `delimiter`: `","` (default), `";"` or `"\t"`
- `bom`: prefix a UTF-8 BOM, which Excel needs to read the file as UTF-8 (default `false`)
- `escapeFormulas`: prefix `'` to string cells starting with `=`, `+`, `-`, `@`, tab or CR, so a
  spreadsheet shows them as text (default `true`)

### `streamify(rows, options: StringifyOptions & { columns })`

Writes an `Iterable` or `AsyncIterable` of objects as a `ReadableStream<Uint8Array<ArrayBuffer>>` holding the
text `stringify` would. The header goes out before the first row is read, rows go out in chunks of
about 16 KB, cancelling stops the source iterator, and a bad cell errors the stream with a
`CSVStringifyError`.

### `CSVParseError`

Carries the 1-based `line` of an unterminated quoted field, text after a closing quote, a record
whose field count differs from the first record's, or a duplicate header.

### `CSVStringifyError`

Carries the `row` index and `column` of a value outside the cell types, an invalid `Date` or a
non-finite number; `row` is absent when the delimiter is unknown.

### Types

`Cell` is `string | number | bigint | boolean | Date | null | undefined`: `null` and `undefined`
write an empty field and a `Date` writes ISO 8601 in UTC. `CellRecord<Row>` accepts rows typed by
an interface, `Column<Row>` is one `{ key, header? }`, and `Delimiter` is `"," | ";" | "\t"`.
`ParseOptions`, `Parsed<T>` (`rows` and `warnings`), `ParseWarning` (`line` and `message`),
`WriteOptions` and `StringifyOptions<Row>` name the options and results above.

## Pattern: Type Uploaded Rows

A check per row turns string records into the values your code works with and collects the rows
it rejects.

```typescript
import { parse } from "@sdxc/csv";
import { isFailure } from "@sdxc/result";

interface Subscriber {
	email: string;
	website: URL;
	seats: number;
}

let parsed = parse(source);
if (isFailure(parsed)) throw parsed.error;

let subscribers: Subscriber[] = [];
let problems: string[] = [];

for (let [index, row] of parsed.data.rows.entries()) {
	let seats = Number(row.seats);
	if (!row.email || !URL.canParse(row.website) || !Number.isInteger(seats)) {
		problems.push(`Row ${index + 2} is incomplete`); // the header is line 1
		continue;
	}
	subscribers.push({ email: row.email, website: new URL(row.website), seats });
}
```

## Pattern: Export From A Paged Query

`streamify` reads an async iterable, so an export streams straight from a paged query while
holding one page in memory.

```typescript
import { streamify } from "@sdxc/csv";

async function* orders(db: Database) {
	let cursor: string | undefined;
	do {
		let page = await db.orders.list({ after: cursor, limit: 500 });
		yield* page.rows;
		cursor = page.next;
	} while (cursor);
}

let body = streamify(orders(db), {
	columns: [
		{ key: "id", header: "Order" },
		{ key: "placedAt", header: "Placed at" },
		{ key: "total", header: "Total" },
	],
});

return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
```

## Pattern: A File Excel Opens Correctly

Excel in decimal-comma locales (Spanish, German, French, Italian) splits a `.csv` on `;`, and
reads it as UTF-8 only when it starts with a BOM. Formula neutralization stays on, so a cell like
`=HYPERLINK(...)` from user input shows as text.

```typescript
import { stringify } from "@sdxc/csv";
import { unwrap } from "@sdxc/result";

let text = unwrap(
	stringify(rows, {
		columns: [
			{ key: "date", header: "Fecha (UTC)" },
			{ key: "name", header: "Nombre" },
		],
		delimiter: ";",
		bom: true,
	}),
);
```

## Pattern: Headerless Records And TSV

With `header: false` the reader returns arrays of fields, and the writer takes arrays of cells.

```typescript
import { parse, stringify } from "@sdxc/csv";
import { unwrap } from "@sdxc/result";

let records = unwrap(parse("a\t1\r\nb\t2", { header: false, delimiter: "\t" })).rows;
// [["a", "1"], ["b", "2"]]

let tsv = unwrap(
	stringify(
		[
			["c", 3],
			["d", null],
		],
		{ delimiter: "\t" },
	),
);
// "c\t3\r\nd\t\r\n"
```

## Pattern: Exchange Data Between Programs

For a file another program reads rather than a spreadsheet, turn formula neutralization off and
`parse` returns exactly the strings `stringify` wrote, quotes and line breaks included.

```typescript
import { parse, stringify } from "@sdxc/csv";
import { unwrap } from "@sdxc/result";

let rows = [{ note: 'said "hi", then left\r\nearly', delta: "-5" }];
let text = unwrap(stringify(rows, { escapeFormulas: false }));

unwrap(parse(text)).rows; // [{ note: 'said "hi", then left\r\nearly', delta: "-5" }]
```

## Pattern: Report Errors To The Caller

Both errors locate the problem: `line` for the reader, `row` and `column` for the writer.

```typescript
import { CSVParseError, CSVStringifyError, parse, stringify } from "@sdxc/csv";
import { isFailure } from "@sdxc/result";

let parsed = parse('a,b\r\n1,"open');
if (isFailure(parsed)) {
	parsed.error instanceof CSVParseError; // true
	parsed.error.line; // 2
}

let written = stringify([{ total: Number.NaN }]);
if (isFailure(written)) {
	written.error instanceof CSVStringifyError; // true
	[written.error.row, written.error.column]; // [0, "total"]
}
```

## Performance

Reading and writing CSV against the packages people install for it: papaparse's `Papa.parse`
and `Papa.unparse`, csv-parse's and csv-stringify's synchronous `parse` and `stringify`, d3-dsv's
`csvParse`, `csvParseRows`, `csvFormat` and `csvFormatRows`, and fast-csv's `parseString` and
`format` streams. The files are orders with an id, a name, an email, a city, a total and a note,
CRLF records under a header.

- **Parse 100 rows to objects**: a spreadsheet upload read into records keyed by the header, 100
  times per call.
- **Parse 50k rows to objects** and **to arrays**: a 50,000-order export read into records, and
  into arrays of fields.
- **Parse 50k quoted rows**: the same export with notes holding commas, doubled quotes and line
  breaks, read into arrays of fields.
- **Stringify 50k objects**: orders written under a header record.
- **Stringify 50k quoted arrays**: records whose notes need quoting, written with no header.
- **Stream 50k objects**: orders from an iterable written through a stream and read to the end,
  against csv-stringify's and fast-csv's Node streams, the rivals that stream.

Every library reads the same rows and writes the same text, up to the line break it ends records
with. They differ from RFC 4180 elsewhere, so the inputs avoid those cases:

- papaparse reads a final CRLF as one more record of one empty field unless `skipEmptyLines` is
  set, as it is here; reports a short row in `errors` instead of failing; and reads text after a
  closing quote into the quoted field.
- d3-dsv and csv-parse read a blank line as a record of one empty field, where this package skips
  it; d3-dsv also returns short rows as they are and splits text after a closing quote into a
  field of its own.
- csv-stringify with `record_delimiter: "windows"` leaves a field holding a bare LF unquoted, so
  it writes LF records here; d3-dsv and fast-csv write LF records too.
- d3-dsv, csv-stringify and fast-csv leave a field with a leading or trailing space unquoted, and
  none of the rivals neutralizes formulas, so no cell starts with a space, `=`, `+`, `-` or `@`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                      |   @sdxc/csv | papaparse 5.7.2 | csv-parse 7.0.3 | d3-dsv 3.0.2 | fast-csv 5.0.8 | csv-stringify 6.9.0 |
| ------------------------------ | ----------: | --------------: | --------------: | -----------: | -------------: | ------------------: |
| parse 100 rows to objects ×100 |  0.97 (1.2) |       3.9 (4.2) |       9.3 (9.7) |    1.0 (1.4) |    16.6 (25.4) |                     |
| parse 50k rows to objects      |   4.0 (5.4) |     14.8 (16.7) |     46.6 (47.8) |    4.4 (5.5) |    62.6 (66.0) |                     |
| parse 50k rows to arrays       |   3.2 (4.2) |      9.8 (11.8) |     40.9 (42.0) |    4.0 (5.1) |    60.8 (62.6) |                     |
| parse 50k quoted rows          |   4.9 (5.9) |       7.9 (9.2) |     44.7 (46.1) |    5.8 (6.9) |    69.6 (73.4) |                     |
| stringify 50k objects          |   7.4 (8.6) |     20.8 (30.6) |                 |  10.7 (11.5) |                |         30.5 (31.7) |
| stringify 50k quoted arrays    |  8.8 (10.3) |     20.2 (34.7) |                 |   9.6 (10.5) |                |         32.1 (33.2) |
| stream 50k objects             | 11.3 (12.3) |                 |                 |              |    38.3 (41.1) |         55.4 (62.5) |

| Node 26.15.0                   |   @sdxc/csv | papaparse 5.7.2 | csv-parse 7.0.3 | d3-dsv 3.0.2 | fast-csv 5.0.8 | csv-stringify 6.9.0 |
| ------------------------------ | ----------: | --------------: | --------------: | -----------: | -------------: | ------------------: |
| parse 100 rows to objects ×100 |   1.0 (1.1) |       5.1 (6.5) |     13.7 (14.1) |    1.4 (1.4) |    20.4 (21.2) |                     |
| parse 50k rows to objects      |  8.1 (10.2) |     25.7 (32.6) |     70.5 (74.3) |   9.0 (11.8) |   98.7 (103.1) |                     |
| parse 50k rows to arrays       |  7.8 (11.7) |     16.0 (19.3) |     49.0 (53.4) |  10.8 (12.8) |    94.9 (98.4) |                     |
| parse 50k quoted rows          | 10.8 (15.9) |     13.5 (19.4) |     54.1 (60.2) |  11.7 (15.8) |  108.3 (112.3) |                     |
| stringify 50k objects          | 12.2 (15.5) |     22.4 (24.1) |                 |  13.4 (15.3) |                |         31.2 (36.6) |
| stringify 50k quoted arrays    | 11.3 (16.4) |     21.3 (23.1) |                 |  13.8 (15.5) |                |         31.2 (38.5) |
| stream 50k objects             | 15.3 (15.5) |                 |                 |              |    38.5 (40.6) |         47.4 (50.2) |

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
		"@sdxc/csv": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
