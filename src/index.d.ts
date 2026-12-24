import type { ComponentFactory, ReactiveBinding } from "udodi";

/** A prop accepted either as a snapshot or a live Udodi binding. */
type MaybeReactive<T> = T | ReactiveBinding<T>;

/** An option with a non-empty primitive value rendered by Udodi Select. */
export interface UdodiSelectOption<
	Value extends string | number | boolean = string,
> {
	value: Value;
	label: string;
	description?: string;
	image?: string;
	disabled?: boolean;
}

/** Helpers passed to a custom selected-value template renderer. */
export interface UdodiSelectValueRenderContext {
	/** Escape dynamic text or an attribute value before interpolating it into `html`. */
	escape(value: unknown): string;
}

/** Validation events that can trigger a Udodi Forms field. */
export type UdodiSelectTrigger =
	| "live"
	| "lazy"
	| "submit"
	| "live lazy"
	| "live submit"
	| "lazy submit"
	| "live lazy submit";

/** Popup side and alignment relative to the trigger. */
export type UdodiSelectPlacement =
	| "bottom-start"
	| "bottom"
	| "bottom-end"
	| "top-start"
	| "top"
	| "top-end";

/** Public props accepted by the Udodi Select component factory. */
export interface UdodiSelectProps<
	Value extends string | number | boolean = string
> {
	/** Available options. Live changes require `bindProp()`. */
	options?: MaybeReactive<UdodiSelectOption<Value>[]>;
	/** Controlled selection. Supplying this prop makes the parent the value owner. */
	value?: MaybeReactive<Value | Value[] | null>;
	/** Initial uncontrolled selection; later changes are ignored. */
	defaultValue?: MaybeReactive<Value | Value[] | null>;
	/** Text shown when there is no selected option. */
	placeholder?: MaybeReactive<string>;
	/** Enables array-valued selection. */
	multiple?: MaybeReactive<boolean>;
	/** Enables local filtering by option label and description. */
	searchable?: MaybeReactive<boolean>;
	/** Displays a control for clearing the current selection. */
	clearable?: MaybeReactive<boolean>;
	/** Prevents user interaction and omits selected values from FormData. */
	disabled?: MaybeReactive<boolean>;
	/** Additional class names merged with the root `udodi-select` class. */
	class?: MaybeReactive<string>;
	/** Additional class names applied to the teleported popup. */
	popupClass?: MaybeReactive<string>;
	/** Custom safe HTML template for the selected value; omitted to show its label. */
	renderValue?: (
		option: UdodiSelectOption<Value>,
		context: UdodiSelectValueRenderContext,
	) => string;
	/** Root element id; also prefixes the generated listbox id. */
	id?: MaybeReactive<string>;
	/** Popup side/alignment relative to the trigger; defaults to bottom-start. */
	placement?: MaybeReactive<UdodiSelectPlacement>;
	/** Pixel gap between the trigger and popup; defaults to 4. */
	offset?: MaybeReactive<number>;
	/** Minimum distance from viewport edges; defaults to 8 pixels. */
	collisionPadding?: MaybeReactive<number>;
	/** Reflects invalid state through root data and trigger ARIA attributes. */
	invalid?: MaybeReactive<boolean>;
	/** Native FormData field name and Udodi Forms field name. */
	name?: MaybeReactive<string>;
	/** Enables built-in required validation when no validator is given. */
	required?: MaybeReactive<boolean>;
	/** Accessible name for the combobox trigger. */
	ariaLabel?: MaybeReactive<string>;
	/** Live Udodi Forms controller binding for the containing `@form`. */
	formController?: MaybeReactive<{
		registerField(
			element: HTMLElement,
			adapter: object,
			context: object,
		): () => void;
	}>;
	/** Validation triggers used when the field is registered with Udodi Forms. */
	trigger?: MaybeReactive<UdodiSelectTrigger>;
	/** Business validator delegated from the containing component. */
	validate?: (
		value: Value | Value[] | null,
		context: object,
	) => boolean | string | Promise<boolean | string>;
	/** Called for user selections and clear actions only. */
	onChange?: (
		value: Value | Value[] | null,
		option: UdodiSelectOption<Value> | null,
	) => void;
	/** Synchronizes controller writes or resets with a controlled parent value. */
	onFormValueChange?: (
		value: Value | Value[] | null,
		meta: { source: "controller" | "reset" },
	) => void;
}

/**
 * Creates a native Udodi select component placeholder.
 *
 * Bind props whose values can change after component creation with `bindProp()`.
 */
export declare const UdodiSelect: ComponentFactory<UdodiSelectProps>;
