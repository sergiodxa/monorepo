/**
 * A canvas that writes SVG, for the drawings of the map where there is no browser to paint them. It answers
 * the calls those drawings make, and one it lacks fails by name, so a picture is never silently incomplete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Where the pen is moved and turned to, and what it paints with. */
interface Pen {
	x: number;
	y: number;
	angle: number;
	fill: string;
	stroke: string;
	width: number;
	dash: readonly number[];
	/** How many clipping groups were open when it was saved. */
	clips: number;
}

/** A whole turn, past which an arc is a circle. */
const TURN = Math.PI * 2;

/** A number with two decimals at most, which a picture of a few hundred units needs no more of. */
function short(value: number): string {
	return String(Math.round(value * 100) / 100);
}

/** Records what is drawn on it as the elements of an SVG. */
export class SVGCanvas {
	#elements: string[] = [];
	#path = "";
	#clipped = 0;
	#saved: Pen[] = [];
	#pen: Pen = {
		x: 0,
		y: 0,
		angle: 0,
		fill: "#000",
		stroke: "#000",
		width: 1,
		dash: [],
		clips: 0,
	};

	/** The canvas as drawings take it; they use only the calls this class answers. */
	get context(): CanvasRenderingContext2D {
		return this as unknown as CanvasRenderingContext2D;
	}

	/** The color of what is filled next; drawings read it back, as they do the two below. */
	get fillStyle(): string {
		return this.#pen.fill;
	}

	set fillStyle(color: string) {
		this.#pen.fill = color;
	}

	get strokeStyle(): string {
		return this.#pen.stroke;
	}

	set strokeStyle(color: string) {
		this.#pen.stroke = color;
	}

	get lineWidth(): number {
		return this.#pen.width;
	}

	set lineWidth(width: number) {
		this.#pen.width = width;
	}

	/** Keeps the pen as it is, for {@link restore} to bring back. */
	save(): void {
		this.#saved.push({ ...this.#pen });
	}

	/** Brings back the pen last saved, and ends the clipping started since. */
	restore(): void {
		let saved = this.#saved.pop();
		if (saved === undefined) return;
		this.#elements.push("</g>".repeat(this.#pen.clips - saved.clips));
		this.#pen = saved;
	}

	/** Moves the pen along the way it is turned. */
	translate(x: number, y: number): void {
		let [cos, sin] = [Math.cos(this.#pen.angle), Math.sin(this.#pen.angle)];
		this.#pen.x += x * cos - y * sin;
		this.#pen.y += x * sin + y * cos;
	}

	/** Turns the pen, in radians. */
	rotate(angle: number): void {
		this.#pen.angle += angle;
	}

	setLineDash(dash: readonly number[]): void {
		this.#pen.dash = dash;
	}

	beginPath(): void {
		this.#path = "";
	}

	moveTo(x: number, y: number): void {
		this.#path += `M${short(x)} ${short(y)}`;
	}

	lineTo(x: number, y: number): void {
		this.#path += `L${short(x)} ${short(y)}`;
	}

	closePath(): void {
		this.#path += "Z";
	}

	rect(x: number, y: number, width: number, height: number): void {
		this.#path += `M${short(x)} ${short(y)}h${short(width)}v${short(height)}h${short(-width)}Z`;
	}

	/** A rectangle with every corner of the same radius, as large as half its short side. */
	roundRect(
		x: number,
		y: number,
		width: number,
		height: number,
		radii: number | readonly number[],
	): void {
		let asked = typeof radii === "number" ? radii : (radii[0] ?? 0);
		let r = Math.min(asked, width / 2, height / 2);
		let corner = (dx: number, dy: number) =>
			`a${short(r)} ${short(r)} 0 0 1 ${short(dx)} ${short(dy)}`;
		this.#path += [
			`M${short(x + r)} ${short(y)}h${short(width - 2 * r)}${corner(r, r)}`,
			`v${short(height - 2 * r)}${corner(-r, r)}`,
			`h${short(2 * r - width)}${corner(-r, -r)}`,
			`v${short(2 * r - height)}${corner(r, -r)}Z`,
		].join("");
	}

	/** An arc drawn clockwise, joined to the path by a line as a canvas joins it. */
	arc(x: number, y: number, radius: number, from: number, to: number): void {
		let r = `${short(radius)} ${short(radius)}`;
		if (Math.abs(to - from) >= TURN - 1e-6) {
			let [left, right] = [short(x - radius), short(x + radius)];
			let row = short(y);
			this.#path += `M${right} ${row}A${r} 0 1 1 ${left} ${row}A${r} 0 1 1 ${right} ${row}Z`;
			return;
		}
		let pointAt = (angle: number) =>
			`${short(x + radius * Math.cos(angle))} ${short(y + radius * Math.sin(angle))}`;
		let large = to - from > Math.PI ? 1 : 0;
		this.#path += `${this.#path === "" ? "M" : "L"}${pointAt(from)}A${r} 0 ${large} 1 ${pointAt(to)}`;
	}

	fill(): void {
		this.#elements.push(`<path d="${this.#path}" fill="${this.#pen.fill}"${this.#moved()}/>`);
	}

	stroke(): void {
		this.#outline(this.#path);
	}

	fillRect(x: number, y: number, width: number, height: number): void {
		this.#elements.push(
			`<rect x="${short(x)}" y="${short(y)}" width="${short(width)}" height="${short(height)}" fill="${this.#pen.fill}"${this.#moved()}/>`,
		);
	}

	strokeRect(x: number, y: number, width: number, height: number): void {
		this.#outline(`M${short(x)} ${short(y)}h${short(width)}v${short(height)}h${short(-width)}Z`);
	}

	/** Hides what is drawn outside the path until the pen is restored. */
	clip(): void {
		let id = `clip-${++this.#clipped}`;
		this.#elements.push(
			`<clipPath id="${id}"><path d="${this.#path}"${this.#moved()}/></clipPath><g clip-path="url(#${id})">`,
		);
		this.#pen.clips++;
	}

	/** The whole picture, of the size given, with every clipping group closed. */
	toSVG(width: number, height: number): string {
		let open = "</g>".repeat(this.#pen.clips);
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${short(width)} ${short(height)}">${this.#elements.join("")}${open}</svg>`;
	}

	/** Draws the line of a path. */
	#outline(path: string): void {
		let { dash, stroke, width } = this.#pen;
		let dashes = dash.length === 0 ? "" : ` stroke-dasharray="${dash.map(short).join(" ")}"`;
		this.#elements.push(
			`<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${short(width)}"${dashes}${this.#moved()}/>`,
		);
	}

	/** Where the pen was moved and turned to, as an attribute; empty when it was not. */
	#moved(): string {
		let { angle, x, y } = this.#pen;
		if (angle === 0 && x === 0 && y === 0) return "";
		let turned = angle === 0 ? "" : ` rotate(${short((angle * 180) / Math.PI)})`;
		return ` transform="translate(${short(x)} ${short(y)})${turned}"`;
	}
}
