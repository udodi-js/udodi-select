/**
 * Checks whether a value is supported by the select's primitive-value API.
 *
 * @param {unknown} value
 * @returns {value is string | number | boolean}
 */
const isPrimitive = (value) =>
	typeof value === "string" ||
	typeof value === "number" ||
	typeof value === "boolean";

/**
 * Returns only valid options, keeping the first occurrence of each value.
 * Option records are passed through without mutation.
 *
 * @template {string | number | boolean} [Value=string]
 * @param {unknown} options
 * @returns {Array<{ value: Value, label: string, description?: string, image?: string, disabled?: boolean }>}
 */
export function normalizeOptions(options) {
	if (!Array.isArray(options)) return [];

	const seen = new Set();
	const normalized = [];

	for (const option of options) {
		if (!option || typeof option !== "object") continue;
		if (!isPrimitive(option.value) || option.value === "" || option.label == null) continue;
		if (seen.has(option.value)) continue;

		seen.add(option.value);
		normalized.push(option);
	}

	return normalized;
}

/**
 * Normalizes a selection to a unique array of supported primitive values.
 *
 * @template {string | number | boolean} Value
 * @param {Value | Value[] | null | undefined} value
 * @param {boolean} multiple
 * @returns {Value[]}
 */
export function selectedArray(value, multiple) {
	if (multiple) {
		if (!Array.isArray(value)) return [];

		const unique = [];

		for (const item of value) {
			if (
				isPrimitive(item) &&
				item !== "" &&
				!unique.some((existing) => Object.is(existing, item))
			) {
				unique.push(item);
			}
		}

		return unique;
	}

	if (!isPrimitive(value)) return [];

	return value === null || value === undefined || value === ""
		? []
		: [value];
}

/**
 * Accepts relative, HTTP, and HTTPS image URLs; rejects other URL schemes.
 *
 * @param {unknown} value
 * @returns {string} A safe URL or an empty string when the value is invalid.
 */
export function safeImageUrl(value) {
	if (typeof value !== "string" || value.trim() === "") return "";

	try {
		const parsed = new URL(value, document.baseURI);
		return parsed.protocol === "http:" || parsed.protocol === "https:"
			? value
			: "";
		
	} catch {
		return "";
	}
}

/**
 * Parses and sanitizes consumer-authored value template markup before it is
 * inserted into the trigger. Keep the renderer presentation-only by removing
 * executable elements, event handlers, Udodi directives, inline styles, and
 * unsafe URL attributes.
 *
 * @param {unknown} markup
 * @returns {DocumentFragment}
 */
export function safeValueTemplate(markup) {
	const template = document.createElement("template");
	template.innerHTML = typeof markup === "string" ? markup : "";

	const blockedElements = new Set([
		"A", "AUDIO", "BASE", "BUTTON", "DETAILS", "EMBED", "FORM", "IFRAME",
		"INPUT", "LINK", "META", "OBJECT", "SCRIPT", "SELECT", "SOURCE", "STYLE",
		"SUMMARY", "TEXTAREA", "VIDEO",
	]);
	const unsafeUrlAttributes = new Set([
		"action", "formaction", "href", "poster", "src", "xlink:href",
	]);
	const elements = template.content.querySelectorAll("*");

	for (const element of elements) {
		if (blockedElements.has(element.tagName)) {
			element.remove();
			continue;
		}

		for (const attribute of [...element.attributes]) {
			const name = attribute.name.toLowerCase();
			if (
				name.startsWith("on") ||
				name.startsWith("@") ||
				name === "style" ||
				name === "srcdoc"
			) {
				element.removeAttribute(attribute.name);
				continue;
			}

			if (unsafeUrlAttributes.has(name)) {
				const safeUrl = safeImageUrl(attribute.value);
				if (safeUrl) element.setAttribute(attribute.name, safeUrl);
				else element.removeAttribute(attribute.name);
			}
		}
	}

	return template.content;
}

/** Escapes dynamic text or attribute values for a renderValue HTML template. */
export function escapeValueMarkup(value) {
	return String(value ?? "").replace(/[&<>"']/g, (character) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;",
	})[character]);
}
