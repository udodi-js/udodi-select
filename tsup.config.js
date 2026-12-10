export default {
  entry: ["src/index.js"],
  format: ["esm"],
  dts: false,
  clean: true,
  minify: false,
  splitting: false,
  external: ["udodi"],
	outDir: "dist",
};
