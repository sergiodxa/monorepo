/**
 * Types for the parts of EJS this suite calls, since the package ships none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

declare module "ejs" {
	const ejs: {
		/** Compiles a template into a function of its data. */
		compile(template: string): (data: object) => string;
		/** Compiles and renders a template once. */
		render(template: string, data: object): string;
	};
	export default ejs;
}
