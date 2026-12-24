// @vitest-environment happy-dom

import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "../src/index.js";
import { describe, expect, it } from "vitest";

const flush = async () => {
	await Promise.resolve();
	await Promise.resolve();
};

function mount(component) {
	const host = document.createElement("div");
	document.body.append(host);
	const instance = render(component(), host);
	return { host, instance };
}

function popupFor(host) {
	const listboxId = host.querySelector('[data-part="trigger"]').getAttribute("aria-controls");
	return document.getElementById(listboxId)?.closest('[data-part="popup"]');
}

describe("UdodiSelect interactions and state", () => {
	it("supports keyboard opening, navigation, wrapping, and selection", async () => {
		const Page = createComponent({
			state: () => ({
				value: "",
				options: [
					{ value: "a", label: "Alpha", disabled: true },
					{ value: "b", label: "Beta" },
					{ value: "c", label: "Charlie" },
				],
			}),
			methods: {
				change(value) {
					this.value = value;
				},
			},
			template: (ctx) => html`
				<main>
					${UdodiSelect({
						options: bindProp(() => ctx.options),
						value: bindProp(() => ctx.value),
						onChange: ctx.change,
					})}
				</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();
		const trigger = host.querySelector('[data-part="trigger"]');

		trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
		await flush();
		expect(trigger.getAttribute("aria-expanded")).toBe("true");

		trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
		await flush();
		expect(trigger.getAttribute("aria-activedescendant")).toContain("-option-2");

		trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
		await flush();
		expect(trigger.getAttribute("aria-activedescendant")).toContain("-option-1");

		trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		await flush();
		expect(instance.context.value).toBe("b");
		expect(trigger.getAttribute("aria-expanded")).toBe("false");

		instance.unmount();
		host.remove();
	});

	it("handles empty and unknown values without selecting an unrelated option", async () => {
		const Page = createComponent({
			state: () => ({ value: "missing" }),
			template: (ctx) => html`
				<main>
					${UdodiSelect({
						options: [
							{ value: "a", label: "Alpha" },
							{ value: "b", label: "Beta" },
						],
						value: bindProp(() => ctx.value),
						placeholder: "Choose",
					})}
				</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		expect(host.querySelector('[data-part="value"]').textContent.trim()).toBe(
			"Choose",
		);
		expect(host.querySelector('[data-part="option"][aria-selected="true"]')).toBeNull();

		instance.unmount();
		host.remove();
	});

	it("does not allow disabled components to open or change", async () => {
		const Page = createComponent({
			state: () => ({ value: "", changes: [] }),
			methods: {
				change(value) {
					this.changes.push(value);
					this.value = value;
				},
			},
			template: (ctx) => html`
				<main>
					${UdodiSelect({
						options: [
							{ value: "a", label: "Alpha" },
							{ value: "b", label: "Beta" },
						],
						value: bindProp(() => ctx.value),
						onChange: ctx.change,
						disabled: true,
					})}
				</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();
		const trigger = host.querySelector('[data-part="trigger"]');
		expect(trigger.disabled).toBe(true);
		trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
		await flush();
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(instance.context.value).toBe("");
		expect(instance.context.changes).toEqual([]);

		instance.unmount();
		host.remove();
	});

	it("clears selections through the public clear action", async () => {
		const Page = createComponent({
			state: () => ({ value: "a" }),
			methods: {
				change(value) {
					this.value = value;
				},
			},
			template: (ctx) => html`
				<main>
					${UdodiSelect({
						options: [{ value: "a", label: "Alpha" }],
						value: bindProp(() => ctx.value),
						clearable: true,
						onChange: ctx.change,
					})}
				</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		host
			.querySelector('[data-part="clear"]')
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();
		expect(instance.context.value).toBe(null);

		instance.unmount();
		host.remove();
	});

	it("initializes and updates an uncontrolled value from defaultValue", async () => {
		const Page = createComponent({
			state: () => ({ changes: [] }),
			methods: {
				change(value) {
					this.changes.push(value);
				},
			},
			template: (ctx) => html`
				<main>${UdodiSelect({
					options: [
						{ value: "a", label: "Alpha" },
						{ value: "b", label: "Beta" },
					],
					defaultValue: "a",
					placeholder: "Choose",
					onChange: ctx.change,
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const trigger = host.querySelector('[data-part="trigger"]');
		expect(host.querySelector('[data-part="value"]').textContent).toBe("Alpha");
		trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();
		[...popupFor(host).querySelectorAll('[data-part="option"]')][1]
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();

		expect(host.querySelector('[data-part="value"]').textContent).toBe("Beta");
		expect(instance.context.changes).toEqual(["b"]);

		instance.unmount();
		host.remove();
	});

	it("keeps controlled display unchanged until the parent updates its bound value", async () => {
		const Page = createComponent({
			state: () => ({ value: "a", changes: [] }),
			methods: {
				change(value) {
					this.changes.push(value);
				},
			},
			template: (ctx) => html`
				<main>${UdodiSelect({
					options: [
						{ value: "a", label: "Alpha" },
						{ value: "b", label: "Beta" },
					],
					value: bindProp(() => ctx.value),
					placeholder: "Choose",
					onChange: ctx.change,
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const trigger = host.querySelector('[data-part="trigger"]');
		trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();
		[...popupFor(host).querySelectorAll('[data-part="option"]')][1]
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();

		expect(instance.context.changes).toEqual(["b"]);
		expect(host.querySelector('[data-part="value"]').textContent).toBe("Alpha");

		instance.context.value = "b";
		await flush();
		expect(host.querySelector('[data-part="value"]').textContent).toBe("Beta");

		instance.context.value = "missing";
		await flush();
		expect(host.querySelector('[data-part="value"]').textContent).toBe("Choose");

		instance.unmount();
		host.remove();
	});

	it("toggles multiple selections without changing the order of remaining values", async () => {
		const Page = createComponent({
			state: () => ({ values: [] }),
			methods: {
				change(value) {
					this.values = value;
				},
			},
			template: (ctx) => html`
				<main>${UdodiSelect({
					options: [
						{ value: "a", label: "Alpha" },
						{ value: "b", label: "Beta" },
						{ value: "c", label: "Gamma" },
					],
					value: bindProp(() => ctx.values),
					multiple: true,
					onChange: ctx.change,
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const trigger = host.querySelector('[data-part="trigger"]');
		trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();
		for (const label of ["Alpha", "Beta", "Gamma"]) {
			[...popupFor(host).querySelectorAll('[data-part="option"]')]
				.find((option) => option.querySelector('[data-part="option-label"]').textContent === label)
				.dispatchEvent(new MouseEvent("click", { bubbles: true }));
			await flush();
		}
		await flush();

		expect(instance.context.values).toEqual(["a", "b", "c"]);
		[...host.querySelectorAll('[data-part="tag-remove"]')][1]
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();
		expect(instance.context.values).toEqual(["a", "c"]);
		expect([...host.querySelectorAll('[data-part="tag-label"]')].map((node) => node.textContent))
			.toEqual(["Alpha", "Gamma"]);

		instance.unmount();
		host.remove();
	});

	it("filters labels and descriptions case-insensitively and clears the query on close", async () => {
		const Page = createComponent({
			template: () => html`
				<main>${UdodiSelect({
					options: [
						{ value: "ng", label: "Nigeria", description: "West Africa" },
						{ value: "gh", label: "Ghana", description: "West Africa" },
						{ value: "ke", label: "Kenya", description: "East Africa" },
					],
					searchable: true,
					ariaLabel: "Country",
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();
		host.querySelector('[data-part="trigger"]').dispatchEvent(
			new MouseEvent("click", { bubbles: true }),
		);
		await flush();

		const search = popupFor(host).querySelector('[data-part="search"]');
		search.value = "aFRiCa";
		search.dispatchEvent(new Event("input", { bubbles: true }));
		await flush();
		expect(popupFor(host).querySelectorAll('[data-part="option"]')).toHaveLength(3);

		search.value = "no match";
		search.dispatchEvent(new Event("input", { bubbles: true }));
		await flush();
		expect(popupFor(host).querySelectorAll('[data-part="option"]')).toHaveLength(0);
		expect(popupFor(host).querySelector('[data-part="empty"]').hidden).toBe(false);

		search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		await flush();
		host.querySelector('[data-part="trigger"]').dispatchEvent(
			new MouseEvent("click", { bubbles: true }),
		);
		await flush();
		expect(popupFor(host).querySelector('[data-part="search"]').value).toBe("");
		expect(popupFor(host).querySelectorAll('[data-part="option"]')).toHaveLength(3);

		instance.unmount();
		host.remove();
	});

	it("updates custom selected-value markup for reactive selections and falls back when cleared", async () => {
		const Page = createComponent({
			state: () => ({ value: "ng" }),
			template: (ctx) => html`
				<main>${UdodiSelect({
					options: [
						{ value: "ng", label: "Nigeria", image: "/flags/ng.svg" },
						{ value: "gh", label: "Ghana", image: "/flags/gh.svg" },
					],
					value: bindProp(() => ctx.value),
					placeholder: "Choose a country",
					renderValue: (option, { escape }) => html`
						<span class="country-value">
							<img class="country-flag" src="${escape(option.image)}" alt="">
							<strong>${escape(option.label)}</strong>
						</span>
					`,
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		let value = host.querySelector('[data-part="value"]');
		expect(value.querySelector("strong").textContent).toBe("Nigeria");
		expect(value.querySelector("img").getAttribute("src")).toBe("/flags/ng.svg");

		instance.context.value = "gh";
		await flush();
		value = host.querySelector('[data-part="value"]');
		expect(host.querySelector('[data-part="value"] strong').textContent).toBe("Ghana");
		expect(host.querySelector('[data-part="value"] img').getAttribute("src")).toBe("/flags/gh.svg");

		instance.context.value = "";
		await flush();
		expect(value.textContent).toBe("Choose a country");
		expect(value.querySelector("img")).toBeNull();

		instance.unmount();
		host.remove();
	});

	it("does not render empty-string option values as selectable choices", async () => {
		const Page = createComponent({
			template: () => html`
				<main>${UdodiSelect({
					options: [
						{ value: "", label: "Reserved" },
						{ value: "valid", label: "Valid" },
					],
					ariaLabel: "Choice",
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();
		host.querySelector('[data-part="trigger"]').dispatchEvent(
			new MouseEvent("click", { bubbles: true }),
		);
		await flush();

		expect([...popupFor(host).querySelectorAll('[data-part="option-label"]')].map((node) => node.textContent))
			.toEqual(["Valid"]);

		instance.unmount();
		host.remove();
	});

	it("applies popupClass to the teleported popup", async () => {
		const Page = createComponent({
			template: () => html`
				<main>${UdodiSelect({
					options: [{ value: "one", label: "One" }],
					popupClass: "country-menu",
				})}</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();
		host.querySelector('[data-part="trigger"]').dispatchEvent(
			new MouseEvent("click", { bubbles: true }),
		);
		await flush();

		expect(popupFor(host).classList.contains("country-menu")).toBe(true);

		instance.unmount();
		host.remove();
	});
});
