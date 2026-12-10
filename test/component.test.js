// @vitest-environment happy-dom

import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "../src/index.js";
import { describe, expect, it } from "vitest";

/** Flushes the component and Forms registration microtasks. */
const flush = async () => {
	await Promise.resolve();
	await Promise.resolve();
};

/** Mounts a component into a connected host for focus and form behavior. */
function mount(component) {
	const host = document.createElement("div");
	document.body.append(host);
	const instance = render(component(), host);
	return { host, instance };
}

describe("UdodiSelect", () => {
	it("supports controlled selection and reports only committed user changes", async () => {
		const Page = createComponent({
			state: () => ({
				selected: "",
				options: [
					{ value: "a", label: "Alpha" },
					{ value: "b", label: "Beta" },
				],
				changes: [],
			}),
			methods: {
				onChange(value, option) {
					this.changes.push([value, option?.label || null]);
					this.selected = value;
				},
			},
			template: (ctx) => html`
				<main>
					${UdodiSelect({
						options: bindProp(() => ctx.options),
						value: bindProp(() => ctx.selected),
						placeholder: "Choose",
						onChange: ctx.onChange,
					})}
				</main>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const trigger = host.querySelector('[data-part="trigger"]');
		expect(trigger.textContent.trim()).toBe("Choose");
		trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));

		const options = document.querySelectorAll('[data-part="option"]');
		expect(options).toHaveLength(2);
		options[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();

		expect(instance.context.selected).toBe("b");
		expect(trigger.textContent.trim()).toBe("Beta");
		expect(instance.context.changes).toEqual([["b", "Beta"]]);
		expect(
			host
				.querySelector('[data-part="root"]')
				.classList.contains("udodi-select"),
		).toBe(true);

		instance.unmount();
		host.remove();
	});

	it("filters options, supports multiple values, and serializes primitive values", async () => {
		const Page = createComponent({
			state: () => ({
				values: [],
				options: [
					{ value: "apple", label: "Apple" },
					{
						value: "banana",
						label: "Banana",
						description: "Yellow fruit",
					},
					{ value: "banana", label: "Duplicate" },
				],
			}),
			methods: {
				change(value) {
					this.values = value;
				},
			},
			template: (ctx) => html`
				<form>
					${UdodiSelect({
						name: "fruit",
						options: bindProp(() => ctx.options),
						value: bindProp(() => ctx.values),
						multiple: true,
						searchable: true,
						clearable: true,
						onChange: ctx.change,
					})}
				</form>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		host
			.querySelector('[data-part="trigger"]')
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		const search = document.querySelector('[data-part="search"]');
		search.value = "yellow";
		search.dispatchEvent(new Event("input", { bubbles: true }));
		await flush();

		const options = document.querySelectorAll('[data-part="option"]');
		expect(options).toHaveLength(1);
		options[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();

		expect(instance.context.values).toEqual(["banana"]);
		expect(new FormData(host.querySelector("form")).getAll("fruit")).toEqual([
			"banana",
		]);
		expect(host.querySelector('[data-part="tag-label"]').textContent).toBe(
			"Banana",
		);

		host
			.querySelector('[data-part="tag-remove"]')
			.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		await flush();

		expect(instance.context.values).toEqual([]);
		expect(new FormData(host.querySelector("form")).getAll("fruit")).toEqual(
			[],
		);

		instance.unmount();
		host.remove();
	});

	it("syncs Forms controller updates and resets without calling onChange", async () => {
		const Page = createComponent({
			state: () => ({ value: "", changes: [], syncs: [] }),
			methods: {
				change(value) {
					this.changes.push(value);
					this.value = value;
				},
				formValue(value, { source }) {
					this.value = value;
					this.syncs.push(source);
				},
				validate(value) {
					return value ? true : "Required";
				},
			},
			template: (ctx) => html`
				<form @form="settings">
					${UdodiSelect({
						name: "choice",
						formController: bindProp(() => ctx.ud.forms.settings),
						options: [{ value: "north", label: "North" }],
						value: bindProp(() => ctx.value),
						validate: ctx.validate,
						trigger: "live lazy submit",
						onChange: ctx.change,
						onFormValueChange: ctx.formValue,
					})}
				</form>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const controller = instance.context.ud.forms.settings;
		expect(controller.getValue("choice")).toBe("");
		expect(controller.setValue("choice", "north")).toBe(true);
		await flush();

		expect(instance.context.value).toBe("north");
		expect(instance.context.changes).toEqual([]);
		expect(instance.context.syncs).toContain("controller");
		expect(new FormData(host.querySelector("form")).getAll("choice")).toEqual([
			"north",
		]);
		expect(controller.reset()).toBeUndefined();
		await flush();

		expect(instance.context.value).toBe("");
		expect(instance.context.changes).toEqual([]);
		expect(instance.context.syncs.at(-1)).toBe("reset");

		instance.unmount();
		host.remove();
	});

	it("clears multiple values with resetField and restores the initial array on reset", async () => {
		const Page = createComponent({
			state: () => ({ values: ["alpha"], syncs: [] }),
			methods: {
				formValue(value, { source }) {
					this.values = value;
					this.syncs.push(source);
				},
			},
			template: (ctx) => html`
				<form @form="settings">
					${UdodiSelect({
						name: "choices",
						formController: bindProp(() => ctx.ud.forms.settings),
						options: [
							{ value: "alpha", label: "Alpha" },
							{ value: "beta", label: "Beta" },
						],
						value: bindProp(() => ctx.values),
						multiple: true,
						onFormValueChange: ctx.formValue,
					})}
				</form>
			`,
		});
		const { host, instance } = mount(Page);
		await flush();

		const controller = instance.context.ud.forms.settings;
		expect(controller.resetField("choices")).toBe(true);
		await flush();

		expect(instance.context.values).toEqual([]);
		expect(controller.getValue("choices")).toEqual([]);
		expect(new FormData(host.querySelector("form")).getAll("choices")).toEqual(
			[],
		);

		controller.reset();
		await flush();

		expect(instance.context.values).toEqual(["alpha"]);
		expect(new FormData(host.querySelector("form")).getAll("choices")).toEqual([
			"alpha",
		]);

		instance.unmount();
		host.remove();
	});
});
