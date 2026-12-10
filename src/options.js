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
		if (!isPrimitive(option.value) || option.label == null) continue;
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
