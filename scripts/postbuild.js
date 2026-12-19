#!/usr/bin/env node
/**
 * udodi-select post-build script.
 *
 * Runs after tsup finishes. It copies package metadata and declarations into
 * dist/, verifies the package entry paths, and checks that source exports have
 * matching public type declarations.
 *
 * Usage: node scripts/postbuild.js
 * Hooked via: "build": "tsup && node scripts/postbuild.js"
 */

import { access, copyFile, mkdir, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SCRIPT_DIR, "..");
const DIST = join(ROOT, "dist");

const FILES_TO_COPY = [
	{ src: "src/index.d.ts", dest: "index.d.ts" },
	{ src: "README.md", dest: "README.md" },
	{ src: "LICENSE", dest: "LICENSE" },
];

const REQUIRED_PACKAGE_FIELDS = [
	"name",
	"version",
	"type",
	"main",
	"module",
	"types",
	"browser",
	"unpkg",
	"jsdelivr",
	"exports",
	"files",
	"peerDependencies",
];

const PUBLIC_ENTRIES = [
	{
		entry: ".",
		js: "src/index.js",
		dts: "dist/index.d.ts",
	},
];

/**
 * Checks whether a path exists.
 *
 * @param {string} path
 * @returns {Promise<boolean>}
 */
async function exists(path) {
	try {
		await access(path, constants.F_OK);
		return true;
	} catch {
		return false;
	}
}

/** Ensures a directory exists. */
async function ensureDir(path) {
	await mkdir(path, { recursive: true });
}

/** Copies declarations and package metadata into the distributable folder. */
async function copyFiles() {
	console.log("Copying distribution files...");

	for (const { src, dest } of FILES_TO_COPY) {
		const sourcePath = join(ROOT, src);
		const destinationPath = join(DIST, dest);

		if (!(await exists(sourcePath))) {
			throw new Error(`Required distribution source is missing: ${src}`);
		}

		await ensureDir(dirname(destinationPath));
		await copyFile(sourcePath, destinationPath);
		console.log(`  ✓ ${src} → dist/${dest}`);
	}
}

/** Verifies package metadata and every published entry path. */
async function verifyPackageJson() {
	console.log("Verifying package.json fields...");

	const packagePath = join(ROOT, "package.json");
	const packageJson = JSON.parse(await readFile(packagePath, "utf8"));
	const missingFields = REQUIRED_PACKAGE_FIELDS.filter(
		(field) => !(field in packageJson),
	);

	if (missingFields.length) {
		throw new Error(
			`package.json is missing required fields: ${missingFields.join(", ")}`,
		);
	}

	const exportsMap = packageJson.exports;
	if (!exportsMap || typeof exportsMap !== "object") {
		throw new Error('package.json must define an "exports" map');
	}

	const rootExport = exportsMap["."];
	if (!rootExport || typeof rootExport !== "object") {
		throw new Error('package.json exports is missing "."');
	}
	if (!rootExport.import || !rootExport.types) {
		throw new Error('package.json exports["."] must define import and types');
	}
	if (!packageJson.peerDependencies?.udodi) {
		throw new Error('package.json must declare peerDependencies.udodi');
	}

	const publishedFiles = packageJson.files || [];
	if (!publishedFiles.includes("dist")) {
		throw new Error('package.json "files" must include "dist"');
	}

	const pathsToCheck = [
		packageJson.main,
		packageJson.module,
		packageJson.types,
		packageJson.browser,
		packageJson.unpkg,
		packageJson.jsdelivr,
		rootExport.import,
		rootExport.types,
	].filter(Boolean);

	for (const relativePath of pathsToCheck) {
		if (!(await exists(join(ROOT, relativePath)))) {
			throw new Error(`Referenced package file does not exist: ${relativePath}`);
		}
	}

	console.log("  ✓ package.json looks good");
}

/**
 * Collects named exports from a JavaScript ESM source file.
 *
 * @param {string} source
 * @returns {{ names: Set<string>, hasDefault: boolean }}
 */
function collectExports(source) {
	const names = new Set();

	for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
		const exportedNames = match[1]
			.split(",")
			.map((part) => part.trim().split(/\s+as\s+/).pop()?.trim())
			.filter(Boolean);
		for (const name of exportedNames) names.add(name);
	}

	for (const match of source.matchAll(
		/export\s+(?:async\s+)?(?:function|const|class|let|var)\s+([A-Za-z_$][\w$]*)/g,
	)) {
		names.add(match[1]);
	}

	return {
		names,
		hasDefault: /\bexport\s+default\b/.test(source),
	};
}

/**
 * Checks that the public declarations cover named/default source exports.
 *
 * @param {string} label
 * @param {string} sourcePath
 * @param {string} declarationPath
 */
async function validateEntryDeclarations(label, sourcePath, declarationPath) {
	const [source, declarations] = await Promise.all([
		readFile(sourcePath, "utf8"),
		readFile(declarationPath, "utf8"),
	]);
	const { names, hasDefault } = collectExports(source);
	const missing = [];

	for (const name of names) {
		const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const declarationPattern = new RegExp(
			[
				`export\\s+(?:declare\\s+)?(?:function|const|class|type|interface|enum)\\s+${escapedName}\\b`,
				`export\\s*\\{[^}]*\\b${escapedName}\\b`,
				`declare\\s+(?:function|const|class|type|interface|enum)\\s+${escapedName}\\b`,
			].join("|"),
		);

		if (!declarationPattern.test(declarations)) missing.push(name);
	}

	if (
		hasDefault &&
		!/export\s+default\b|export\s*\{[^}]*\bdefault\b/.test(declarations)
	) {
		missing.push("default");
	}

	if (missing.length) {
		throw new Error(`[${label}] Missing declarations: ${missing.join(", ")}`);
	}

	console.log(`  ✓ ${label}: ${names.size} export(s) have declarations`);
}

/** Validates declarations for every package entry point. */
async function validateExportsHaveDeclarations() {
	console.log("Validating exports have declarations...");

	for (const { entry, js, dts } of PUBLIC_ENTRIES) {
		await validateEntryDeclarations(
			entry,
			join(ROOT, js),
			join(ROOT, dts),
		);
	}
}

async function main() {
	console.log("\n udodi-select post-build\n");

	if (!(await exists(DIST))) {
		throw new Error("dist/ folder does not exist. Did tsup run successfully?");
	}
	if (!(await exists(join(DIST, "index.js")))) {
		throw new Error("Expected tsup output missing: dist/index.js");
	}
	if (!(await exists(join(DIST, "udodi-select.global.js")))) {
		throw new Error("Expected tsup IIFE output missing: dist/udodi-select.global.js");
	}

	await copyFiles();
	await verifyPackageJson();
	await validateExportsHaveDeclarations();

	console.log("\n✅ Post-build completed successfully\n");
}

main().catch((error) => {
	console.error("\n❌ Post-build failed:\n", error.message || error);
	process.exit(1);
});
