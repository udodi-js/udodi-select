import * as Udodi from "udodi";
import { escapeValueMarkup, normalizeOptions, safeImageUrl, safeValueTemplate, selectedArray } from "./options.js";
import { trackAnchoredPopup, trackOpenSelect } from "./coordination.js";

/** @typedef {import("./index.d.ts").UdodiSelectProps} UdodiSelectProps */

let instanceId = 0;
const rootsByContext = new WeakMap();
const openReleases = new WeakMap();
const popupPositions = new WeakMap();
const emptyValue = (multiple) => (multiple ? [] : null);
const { createComponent, effect, registerFormField } = Udodi;

/**
 * Internal Udodi component that owns interaction state and adapts the public
 * select props to Udodi's template and lifecycle APIs.
 */
const UdodiSelectComponent = createComponent({
	name: "UdodiSelect",
	state() {
		return {
			uid: ++instanceId,
			open: false,
			query: "",
			activeIndex: -1,
			internalValue: undefined,
		};
	},
	computed: {
		normalizedOptions(ctx) {
			return normalizeOptions(ctx.options);
		},

		selectedValue(ctx) {
			if (ctx.value !== undefined) return ctx.value;
			if (ctx.internalValue !== undefined) return ctx.internalValue;
			return ctx.defaultValue === undefined
				? emptyValue(Boolean(ctx.multiple))
				: ctx.defaultValue;
		},

		selectedValues(ctx) {
			return selectedArray(ctx.selectedValue, Boolean(ctx.multiple));
		},

		selectedOptions(ctx) {
			return ctx.normalizedOptions.filter((option) =>
				ctx.selectedValues.some((value) => Object.is(value, option.value)),
			);
		},

		visibleOptions(ctx) {
			const query = String(ctx.query || "").trim().toLocaleLowerCase();
			if (!ctx.searchable || query === "") return ctx.normalizedOptions;
			return ctx.normalizedOptions.filter((option) =>
				String(option.label).toLocaleLowerCase().includes(query) ||
				String(option.description || "").toLocaleLowerCase().includes(query),
			);
		},

		selectedOption(ctx) {
			return ctx.selectedOptions[0] || null;
		},

		placeholderText(ctx) {
			return typeof ctx.placeholder === "string"
				? ctx.placeholder
				: "Select an option";
		},

		displayValue(ctx) {
			if (ctx.multiple) {
				return ctx.selectedOptions.length
					? ctx.selectedOptions.length + " selected"
					: ctx.placeholderText;
			}

			return ctx.selectedOption
				? String(ctx.selectedOption.label)
				: ctx.placeholderText;
		},

		rootClass(ctx) {
			return [
				"udodi-select",
				typeof ctx.class === "string" ? ctx.class : "",
			]
				.filter(Boolean)
				.join(" ");
		},

		popupClass(ctx) {
			return typeof ctx.popupClass === "string" ? ctx.popupClass : "";
		},

		listboxId(ctx) {
			return (ctx.id || ("udodi-select-" + ctx.uid)) + "-listbox";
		},

		activeOptionId(ctx) {
			return ctx.open && ctx.activeIndex >= 0
				? ctx.listboxId + "-option-" + ctx.activeIndex
				: "";
		},

		formValues(ctx) {
			return ctx.fieldName && !ctx.disabled ? ctx.selectedValues : [];
		},

		isEmpty(ctx) {
			return ctx.selectedValues.length === 0;
		},

		canClear(ctx) {
			return Boolean(ctx.clearable && !ctx.disabled && !ctx.isEmpty);
		},

		noResults(ctx) {
			return ctx.visibleOptions.length === 0;
		},

		multipleState(ctx) {
			return Boolean(ctx.multiple);
		},

		searchableState(ctx) {
			return Boolean(ctx.searchable);
		},

		ariaExpanded(ctx) {
			return String(Boolean(ctx.open));
		},

		ariaInvalid(ctx) {
			return String(Boolean(ctx.invalid));
		},

		ariaRequired(ctx) {
			return String(Boolean(ctx.required));
		},

		ariaDisabled(ctx) {
			return String(Boolean(ctx.disabled));
		},

		ariaMultiple(ctx) {
			return String(Boolean(ctx.multiple));
		},

		isInvalid(ctx) {
			return Boolean(ctx.invalid);
		},

		isDisabled(ctx) {
			return Boolean(ctx.disabled);
		},
	},

	watch: {
		popupPlacementChange: {
			deps: ["placement", "offset", "collisionPadding"],
			handler() {
				if (this.open) popupPositions.get(this)?.update();
			},
		},
	},

	methods: {
		isSelected(value) {
			return this.selectedValues.some((selected) => Object.is(selected, value));
		},

		isOptionDisabled(value) {
			return Boolean(value);
		},

		isActive(index) {
			return this.open && this.activeIndex === index;
		},

		optionId(index) {
			return this.listboxId + "-option-" + index;
		},

		optionImage(value) {
			return safeImageUrl(value);
		},

		/** Returns the accessible label for a selected-value removal button. */
		removeLabel(label) {
			return "Remove " + String(label) + " selected option";
		},

		hasImage(value) {
			return typeof value === "string" && safeImageUrl(value) !== "";
		},
		hasDescription(value) {
			return value !== undefined && value !== null && value !== "";
		},

		/**
		 * Opens or closes the popup and updates shared outside-click tracking.
		 */
		setOpen(value) {
			this.open = Boolean(value);
			const root = rootsByContext.get(this);
			const trigger = this.refs.trigger;
			const popup = this.refs.popup;
			const release = openReleases.get(this);

			if (this.open && root && trigger && popup && !release) {
				openReleases.set(
					this,
					trackOpenSelect(root, popup, () => this.setOpen(false)),
				);

				popupPositions.set(
					this,
					trackAnchoredPopup(trigger, popup, () => ({
						placement: this.placement,
						offset: this.offset ?? 4,
						collisionPadding: this.collisionPadding ?? 8,
					})),
				);

			} else if (!this.open && release) {
				release();
				openReleases.delete(this);
				popupPositions.get(this)?.release();
				popupPositions.delete(this);
			}
		},

		/**
		 * Opens the popup and activates the selected or first enabled option.
		 */
		openList() {
			if (this.disabled) return;

			this.query = "";
			this.setOpen(true);

			const selectedIndex = this.visibleOptions.findIndex(
				(option) => this.isSelected(option.value) && !option.disabled,
			);

			this.activeIndex = selectedIndex >= 0 ? selectedIndex : this.nextEnabled(-1, 1);

			if (this.searchable) queueMicrotask(() => this.refs.search?.focus());
		},

		toggleOpen() {
			if (this.open) this.closeList(true);
			else this.openList();
		},

		/** Closes the popup and optionally restores trigger focus. */
		closeList(restoreFocus = false) {
			this.setOpen(false);
			this.query = "";
			this.activeIndex = -1;
			if (restoreFocus) this.refs.trigger?.focus();
		},

		nextEnabled(from, direction) {
			const options = this.visibleOptions;
			if (!options.length) return -1;

			for (let step = 1; step <= options.length; step++) {
				const index = (from + direction * step + options.length) % options.length;
				if (!options[index].disabled) return index;
			}

			return -1;
		},

		moveActive(direction) {
			this.activeIndex = this.nextEnabled(this.activeIndex, direction);
		},

		/**
		 * Commits a user selection, updates uncontrolled state, and notifies the
		 * parent.
		 */
		commitValue(value, option) {
			if (this.value === undefined) this.internalValue = value;
			if (typeof this.onChange === "function") {
				this.onChange(value, option || null);
			}

			this.refs.trigger?.dispatchEvent(new Event("input", { bubbles: true }));
		},

		selectOption(event, value) {
			event?.preventDefault();
			const option = this.normalizedOptions.find((item) =>
				Object.is(item.value, value),
			);

			if (!option || option.disabled || this.disabled) return;

			let nextValue = option.value;
			if (this.multiple) {
				const selected = this.selectedValues;
				nextValue = selected.some((item) => Object.is(item, option.value))
					? selected.filter((item) => !Object.is(item, option.value))
					: [...selected, option.value];
			}

			this.commitValue(nextValue, option);

			if (!this.multiple) this.closeList(true);
		},

		removeOption(event, value) {
			event?.stopPropagation();

			if (this.disabled || !this.multiple) return;

			const option = this.normalizedOptions.find((item) =>
				Object.is(item.value, value),
			);

			const nextValues = this.selectedValues.filter(
				(item) => !Object.is(item, value),
			);
			
			this.commitValue(nextValues, option);
		},

		clearSelection(event) {
			event?.stopPropagation();
			if (this.disabled || !this.clearable) return;
			this.commitValue(emptyValue(Boolean(this.multiple)), null);
		},

		onTriggerKeydown(event) {
			if (this.disabled) return;

			switch (event.key) {
				case "ArrowDown":
					event.preventDefault();
					if (!this.open) this.openList();
					else this.moveActive(1);
					break;

				case "ArrowUp":
					event.preventDefault();
					if (!this.open) this.openList();
					else this.moveActive(-1);
					break;

				case "Home":
					if (this.open) {
						event.preventDefault();
						this.activeIndex = this.nextEnabled(-1, 1);
					}

					break;

				case "End":
					if (this.open) {
						event.preventDefault();
						this.activeIndex = this.nextEnabled(0, -1);
					}

					break;

				case "Enter":
				case " ":
					event.preventDefault();
					if (!this.open) this.openList();
					else if (this.activeIndex >= 0) {
						this.selectOption(
							event,
							this.visibleOptions[this.activeIndex]?.value,
						);
					}

					break;

				case "Escape":
					if (this.open) {
						event.preventDefault();
						this.closeList(true);
					}

					break;

				default:
					if (
						this.searchable &&
						event.key.length === 1 &&
						!event.ctrlKey &&
						!event.metaKey &&
						!event.altKey
					) {
						if (!this.open) this.openList();
						this.query += event.key;
					}
			}
		},

		onSearchKeydown(event) {
			switch (event.key) {
				case "ArrowDown":
					event.preventDefault();
					this.moveActive(1);
					break;

				case "ArrowUp":
					event.preventDefault();
					this.moveActive(-1);
					break;

				case "Enter":
					event.preventDefault();
					if (this.activeIndex >= 0) {
						this.selectOption(
							event,
							this.visibleOptions[this.activeIndex]?.value,
						);
					}

					break;

				case "Escape":
					event.preventDefault();
					this.closeList(true);
					break;

				case "Tab":
					this.closeList(false);
					break;
			}
		},

		/** Applies a Forms controller write without reporting a user selection. */
		setFormValue(value, meta) {
			if (this.value !== undefined) {
				if (typeof this.onFormValueChange === "function") {
					this.onFormValueChange(value, meta);
				}

				return;
			}

			this.internalValue = value;
		},

		/**
		 * Delegates to the supplied validator or applies the built-in required
		 * rule.
		 */
		validateFormValue(value, validationContext) {
			if (typeof this.validate === "function") {
				return this.validate(value, validationContext);
			}

			if (!this.required) return true;

			const empty = Array.isArray(value)
				? value.length === 0
				: value == null || value === "";
			
			return empty ? "This field is required" : true;
		},
	},

	template: () => `
		<div
			class="udodi-select"
			data-part="root"
			@attr="class=rootClass id=id data-open=open data-disabled=isDisabled data-invalid=isInvalid data-multiple=multipleState"
		>
			<div data-part="tags" @show="multipleState">
				<span data-part="tag" @for="selectedOption selectedOptions" @key="selectedOption.value">
					<span data-part="tag-label" @text="selectedOption.label"></span>
					<button
						type="button"
						data-part="tag-remove"
						@on="click=removeOption:selectedOption.value"
						@attr="aria-label=removeLabel(selectedOption.label) disabled=isDisabled=>'disabled'"
					>Remove</button>
				</span>
			</div>
			<button
				type="button"
				role="combobox"
				data-part="trigger"
				@ref="trigger"
				aria-haspopup="listbox"
				@attr="aria-label=ariaLabel aria-expanded=ariaExpanded aria-controls=listboxId aria-activedescendant=activeOptionId aria-invalid=ariaInvalid aria-required=ariaRequired aria-disabled=ariaDisabled disabled=isDisabled=>'disabled'"
				@on="click=toggleOpen keydown=onTriggerKeydown"
			>
				<span data-part="value" @ref="valueContent" @text="displayValue"></span>
			</button>
			<button
				type="button"
				data-part="clear"
				@show="canClear"
				@on="click=clearSelection"
				aria-label="Clear selection"
			>Clear</button>
			<div data-part="popup" data-udodi-select-popup @attr="class=popupClass" @ref="popup" @show="open" @teleport="overlay">
				<input
					type="search"
					data-part="search"
					@ref="search"
					@bind="query"
					@show="searchableState"
					@on="keydown=onSearchKeydown"
					@attr="aria-controls=listboxId aria-activedescendant=activeOptionId"
					aria-label="Search options"
				>
				<ul
					role="listbox"
					data-part="listbox"
					@ref="listbox"
					@attr="id=listboxId aria-multiselectable=ariaMultiple"
				>
					<li
						role="option"
						data-part="option"
						@for="option optionIndex visibleOptions"
						@key="option.value"
						@attr="id=optionId(optionIndex) aria-selected=isSelected(option.value) data-active=isActive(optionIndex) data-selected=isSelected(option.value) data-disabled=option.disabled aria-disabled=isOptionDisabled(option.disabled)"
						@on="click=selectOption:option.value"
					>
						<img @if="hasImage(option.image)" @attr="src=optionImage(option.image)" alt="" data-part="option-image">
						<span data-part="option-label" @text="option.label"></span>
						<span data-part="option-description" @show="hasDescription(option.description)" @text="option.description"></span>
					</li>
					<li data-part="empty" @show="noResults">No options available</li>
				</ul>
			</div>
			<input
				type="hidden"
				data-part="form-value"
				@for="formValue formValues"
				@key="formValue"
				@attr="name=fieldName value=formValue disabled=isDisabled=>'disabled'"
			>
		</div>
	`,

	/** Registers interaction cleanup and the optional Udodi Forms adapter. */
	onMount(root, ctx) {
		rootsByContext.set(ctx, root);
		ctx.cleanup(() => {
			rootsByContext.delete(ctx);
			openReleases.get(ctx)?.();
			openReleases.delete(ctx);
			popupPositions.get(ctx)?.release();
			popupPositions.delete(ctx);
		});

		if (
			ctx.value === undefined &&
			ctx.internalValue === undefined &&
			ctx.defaultValue !== undefined
		) {
			ctx.internalValue = ctx.defaultValue;
		}

		if (typeof ctx.renderValue === "function") {
			const stopRenderingValue = effect(() => {
				const target = ctx.refs.valueContent;
				if (!target) return;
				if (ctx.multiple) {
					target.textContent = ctx.displayValue;
					return;
				}

				const option = ctx.selectedOption;
				if (!option) {
					target.textContent = ctx.placeholderText;
					return;
				}

				try {
					target.replaceChildren(safeValueTemplate(ctx.renderValue(option, {
						escape: escapeValueMarkup,
					})));
				} catch (error) {
					console.error("[udodi-select] renderValue failed:", error);
					target.textContent = String(option.label);
				}
			});

			ctx.cleanup(stopRenderingValue);
		}

		if (ctx.fieldName && typeof registerFormField === "function") {
			const trigger = root.querySelector('[data-part="trigger"]');
			const popup = ctx.refs.popup;

			if (trigger) {
				const focusWithin = () => trigger.dispatchEvent(new Event("ud:form-focus"));
				const focusOut = (event) => {
					if (
						!root.contains(event.relatedTarget) &&
						!popup?.contains(event.relatedTarget)
					) {
						trigger.dispatchEvent(new Event("ud:form-blur"));
					}
				};

				root.addEventListener("focusin", focusWithin);
				root.addEventListener("focusout", focusOut);
				popup?.addEventListener("focusin", focusWithin);
				popup?.addEventListener("focusout", focusOut);

				ctx.cleanup(() => {
					root.removeEventListener("focusin", focusWithin);
					root.removeEventListener("focusout", focusOut);
					popup?.removeEventListener("focusin", focusWithin);
					popup?.removeEventListener("focusout", focusOut);
				});

				registerFormField(trigger, {
					name: ctx.fieldName,
					getController: () => ctx.formController,
					getValue: () => ctx.selectedValue,
					setValue: (value, meta) => {
						const resetValue = meta.source === "reset" && value === "" && ctx.multiple
							? emptyValue(true)
							: value;
						ctx.setFormValue(resetValue, meta);
					},
					validate: (value, validationContext) => ctx.validateFormValue(value, validationContext),
					focusTarget: trigger,
					eventTarget: trigger,
					eventName: "input",
					trigger: ctx.trigger || "live",
					
				}, ctx);
			}
		}
	},
});

/**
 * Creates a Udodi Select placeholder and maps its public `name` prop to an
 * unreserved internal component prop.
 *
 * @param {UdodiSelectProps} [props={}]
 * @returns {ReturnType<typeof UdodiSelectComponent>}
 */
export function UdodiSelect(props = {}) {
	const { name, ...componentProps } = props;
	return UdodiSelectComponent({ ...componentProps, fieldName: name });
}
