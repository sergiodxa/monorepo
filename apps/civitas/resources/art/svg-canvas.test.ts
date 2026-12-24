/**
 * Tests for the canvas that writes SVG: the shapes a drawing makes, where the pen was, and that clipping ends
 * where it was asked to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { SVGCanvas } from "./svg-canvas";

/** The elements a drawing leaves, without the root around them. */
function drawn(draw: (canvas: SVGCanvas) => void): string {
	let canvas = new SVGCanvas();
	draw(canvas);
	return canvas.toSVG(10, 20).replace(/^<svg[^>]*>|<\/svg>$/g, "");
}

describe("SVGCanvas", () => {
	test("has the size it is asked for", () => {
		expect(new SVGCanvas().toSVG(10, 20)).toBe(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"></svg>',
		);
	});

	test("fills a path with the color it had when it was filled", () => {
		let elements = drawn((canvas) => {
			canvas.fillStyle = "red";
			canvas.beginPath();
			canvas.moveTo(0, 0);
			canvas.lineTo(1.005, 2);
			canvas.closePath();
			canvas.fill();
			canvas.fillStyle = "blue";
		});
		expect(elements).toBe('<path d="M0 0L1 2Z" fill="red"/>');
	});

	test("answers what the pen is set to, which drawings place their lines by", () => {
		let canvas = new SVGCanvas();
		canvas.lineWidth = 3;
		canvas.strokeStyle = "red";
		canvas.fillStyle = "blue";
		expect([canvas.lineWidth, canvas.strokeStyle, canvas.fillStyle]).toEqual([3, "red", "blue"]);
	});

	test("a whole turn is a circle, and part of one is an arc", () => {
		let circle = drawn((canvas) => {
			canvas.beginPath();
			canvas.arc(5, 5, 2, 0, Math.PI * 2);
			canvas.fill();
		});
		expect(circle).toContain('d="M7 5A2 2 0 1 1 3 5A2 2 0 1 1 7 5Z"');

		let half = drawn((canvas) => {
			canvas.beginPath();
			canvas.arc(5, 5, 2, 0, Math.PI);
			canvas.stroke();
		});
		expect(half).toContain('d="M7 5A2 2 0 0 1 3 5" fill="none"');
	});

	test("moves along the way the pen is turned, until it is restored", () => {
		let elements = drawn((canvas) => {
			canvas.save();
			canvas.translate(4, 4);
			canvas.rotate(Math.PI / 2);
			canvas.translate(1, 0);
			canvas.fillRect(0, 0, 1, 1);
			canvas.restore();
			canvas.fillRect(0, 0, 1, 1);
		});
		expect(elements).toBe(
			'<rect x="0" y="0" width="1" height="1" fill="#000" transform="translate(4 5) rotate(90)"/>' +
				'<rect x="0" y="0" width="1" height="1" fill="#000"/>',
		);
	});

	test("ends the clipping where the pen is restored", () => {
		let elements = drawn((canvas) => {
			canvas.save();
			canvas.beginPath();
			canvas.rect(0, 0, 2, 2);
			canvas.clip();
			canvas.fillRect(0, 0, 9, 9);
			canvas.restore();
			canvas.fillRect(5, 5, 1, 1);
		});
		expect(elements).toMatch(/<g clip-path="url\(#clip-1\)"><rect[^>]*\/><\/g><rect[^>]*\/>$/);
	});
});
