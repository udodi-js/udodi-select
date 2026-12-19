
import { defineConfig } from "tsup";

const shared = {
	outDir: "dist",
	sourcemap: true,
	target: "es2020",
	dts: false,
	splitting: false,
	treeshake: true,
};

const browserAdapter = {
	name: "udodi-browser-global",
	setup(build) {
		build.onResolve({ filter: /^udodi$/ }, () => ({
			path: "udodi-browser-global",
			namespace: "udodi-browser-global",
		}));

		build.onLoad(
			{ filter: /.*/, namespace: "udodi-browser-global" },
			() => ({
				loader: "js",
				contents: `
					const udodi = () => globalThis.Udodi;

					export const createComponent = (...args) =>
						udodi().createComponent(...args);

					export const effect = (...args) =>
						udodi().effect(...args);

					export const registerFormField = (...args) =>
						udodi().registerFormField(...args);
				`,
			}),
		);
	},
};

export default defineConfig([
	// ESM build — npm and bundlers
	{
		...shared,
		entry: {
			index: "src/index.js",
		},
		format: ["esm"],
		external: ["udodi"],
		clean: true,
		minify: true,
	},

	// IIFE build — CDN and browser global
	{
		...shared,
		entry: {
			"udodi-select": "src/index.js",
		},
		format: ["iife"],
		globalName: "UdodiSelect",
		external: [],
		esbuildPlugins: [browserAdapter],
		minify: true,
		outExtension() {
			return { js: ".global.js" };
		},
	},
]);
