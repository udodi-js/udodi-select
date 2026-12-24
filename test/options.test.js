// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import {
	escapeValueMarkup,
	normalizeOptions,
	safeImageUrl,
	safeValueTemplate,
	selectedArray,
} from "../src/options.js";

describe("option and value utilities", () => {
	it("normalizes valid options and keeps the first duplicate value", () => {
		expect(
			normalizeOptions([
				{ value: "a", label: "Alpha" },
				{ value: "a", label: "Duplicate" },
				{ value: 2, label: "Two" },
				{ value: true, label: "Enabled" },
				{ value: "", label: "Reserved empty value" },
				{ value: "missing-label" },
				null,
			]),
		).toEqual([
			{ value: "a", label: "Alpha" },
			{ value: 2, label: "Two" },
			{ value: true, label: "Enabled" },
		]);
		expect(normalizeOptions(null)).toEqual([]);
	});

	it("normalizes single and multiple selections consistently", () => {
		expect(selectedArray("", false)).toEqual([]);
		expect(selectedArray("a", false)).toEqual(["a"]);
		expect(selectedArray(null, false)).toEqual([]);
		expect(selectedArray(["a", "a", 2, "", "a"], true)).toEqual(["a", 2]);
		expect(selectedArray(["a", null, undefined, {}], true)).toEqual(["a"]);
		expect(selectedArray("a", true)).toEqual([]);
		expect(selectedArray([1, "1"], true)).toEqual([1, "1"]);
	});

	it("accepts only supported image URL schemes", () => {
		expect(safeImageUrl("https://example.com/a.png")).toBe(
			"https://example.com/a.png",
		);
		expect(safeImageUrl("/images/a.png")).toBe("/images/a.png");
		expect(safeImageUrl("javascript:alert(1)")).toBe("");
		expect(safeImageUrl("data:text/html,test")).toBe("");
	});

	it("sanitizes custom value markup", () => {
		const fragment = safeValueTemplate(
			'<span onclick="run()" style="color:red" data-safe="yes">Alpha</span>' +
				'<img src="javascript:alert(1)" onerror="run()">' +
				'<script>alert(1)</script><a href="https://example.com">Link</a>',
		);
		const container = document.createElement("div");
		container.append(fragment);

		expect(container.querySelector("script")).toBeNull();
		expect(container.querySelector("[onclick], [onerror], [style]")).toBeNull();
		expect(container.querySelector("[data-safe]").textContent).toBe("Alpha");
		expect(container.querySelector("img").hasAttribute("src")).toBe(false);
		expect(container.querySelector("a")).toBeNull();
	});

	it("escapes dynamic renderer text", () => {
		expect(escapeValueMarkup(`<b>&"'`)).toBe("&lt;b&gt;&amp;&quot;&#39;");
	});
});
