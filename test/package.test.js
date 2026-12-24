import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const readPackageFile = (path) =>
	readFileSync(join(packageRoot, path), "utf8");

describe("udodi-select package output", () => {
	it("points package entry fields at built distribution files", () => {
		const packageJson = JSON.parse(readPackageFile("package.json"));
		const entry = packageJson.exports["."];

		expect(packageJson.main).toBe("./dist/index.js");
		expect(packageJson.module).toBe("./dist/index.js");
		expect(packageJson.types).toBe("./dist/index.d.ts");
		expect(entry.import).toBe("./dist/index.js");
		expect(entry.types).toBe("./dist/index.d.ts");
		expect(readPackageFile("dist/index.js")).toContain("UdodiSelect");
		expect(readPackageFile("dist/index.d.ts")).toContain("UdodiSelect");
	});

	it("copies the package declarations and metadata into dist", () => {
		expect(readPackageFile("dist/index.d.ts")).toBe(
			readPackageFile("src/index.d.ts"),
		);
		expect(readPackageFile("dist/README.md")).toBe(readPackageFile("README.md"));
		expect(readPackageFile("dist/LICENSE")).toBe(readPackageFile("LICENSE"));
	});

	it("builds an IIFE global that requires the Udodi browser global", () => {
		const context = {
			Udodi: {
				createComponent: () => () => {},
				effect: () => () => {},
				registerFormField: () => {},
			},
		};
		context.globalThis = context;
		vm.runInNewContext(readPackageFile("dist/udodi-select.global.js"), context);

		expect(context.UdodiSelect).toBeTruthy();
		expect(context.UdodiSelect.UdodiSelect).toBeTypeOf("function");
	});
});
