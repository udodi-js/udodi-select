const openInstances = new Map();
let listening = false;

/**
 * Closes open selects when a pointer lands outside both their root and popup.
 *
 * @param {PointerEvent} event
 */
function closeOutside(event) {
	for (const [instance, close] of openInstances) {
		if (
			!instance.root.contains(event.target) &&
			!instance.popup.contains(event.target)
		) {
			close();
		}
	}
}

/** Installs the shared document listener when the first select opens. */
function ensureListener() {
	if (listening) return;
	
	document.addEventListener("pointerdown", closeOutside, true);
	listening = true;
}

/** Removes the shared document listener after the final select closes. */
function releaseListenerIfIdle() {
	if (openInstances.size || !listening) return;

	document.removeEventListener("pointerdown", closeOutside, true);
	listening = false;
}

/**
 * Tracks an open select and returns a function that releases its registration.
 *
 * @param {HTMLElement} root
 * @param {HTMLElement} popup
 * @param {() => void} close
 * @returns {() => void}
 */
export function trackOpenSelect(root, popup, close) {
	const instance = { root, popup };
	openInstances.set(instance, close);
	ensureListener();

	return () => {
		openInstances.delete(instance);
		releaseListenerIfIdle();
	};
}

/**
 * Positions a teleported popup against its trigger and keeps it anchored while
 * the viewport or either element changes size or position.
 *
 * @param {HTMLElement} anchor
 * @param {HTMLElement} popup
 * @param {() => {
 *   placement?: string,
 *   offset?: number,
 *   collisionPadding?: number
 * }} getOptions
 * @returns {{ update: () => void, release: () => void }}
 */
export function trackAnchoredPopup(anchor, popup, getOptions) {
	let frame = 0;
	let released = false;

	const requestFrame = window.requestAnimationFrame?.bind(window) ||
		((callback) => window.setTimeout(callback, 16));
	const cancelFrame = window.cancelAnimationFrame?.bind(window) ||
		window.clearTimeout.bind(window);

	const update = () => {
		if (released || frame) return;

		frame = requestFrame(() => {
			frame = 0;
			if (released || !anchor.isConnected || !popup.isConnected) return;
			positionPopup(anchor, popup, getOptions());
		});
	};

	const resizeObserver = typeof ResizeObserver === "function"
		? new ResizeObserver(update)
		: null;
	
	resizeObserver?.observe(anchor);
	resizeObserver?.observe(popup);
	window.addEventListener("resize", update);
	window.addEventListener("scroll", update, true);
	window.visualViewport?.addEventListener("resize", update);
	window.visualViewport?.addEventListener("scroll", update);

	update();

	return {
		update,
		release() {
			if (released) return;

			released = true;

			if (frame) cancelFrame(frame);

			resizeObserver?.disconnect();
			window.removeEventListener("resize", update);
			window.removeEventListener("scroll", update, true);
			window.visualViewport?.removeEventListener("resize", update);
			window.visualViewport?.removeEventListener("scroll", update);

			popup.style.removeProperty("position");
			popup.style.removeProperty("top");
			popup.style.removeProperty("left");
			popup.style.removeProperty("min-width");
			popup.style.removeProperty("max-width");
			popup.style.removeProperty("max-height");
			popup.style.removeProperty("overflow-y");
			popup.style.removeProperty("z-index");
			popup.style.removeProperty("visibility");
			popup.removeAttribute("data-placement");
		},
	};
}

/**
 * Calculates a viewport-safe position for a popup and applies its geometry.
 *
 * @param {HTMLElement} anchor
 * @param {HTMLElement} popup
 * @param {{ placement?: string, offset?: number, collisionPadding?: number }} options
 */
function positionPopup(anchor, popup, options) {
	const rect = anchor.getBoundingClientRect();
	const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
	const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
	const padding = Math.max(0, Number(options.collisionPadding) || 0);
	const gap = Math.max(0, Number(options.offset) || 0);
	const maxWidth = Math.max(0, viewportWidth - padding * 2);
	popup.style.maxWidth = `${Math.floor(maxWidth)}px`;
	const popupRect = popup.getBoundingClientRect();
	const [requestedSide, requestedAlignment] = parsePlacement(options.placement);
	const availableBelow = viewportHeight - rect.bottom - padding - gap;
	const availableAbove = rect.top - padding - gap;
	let side = requestedSide;

	if (
		(side === "bottom" && popupRect.height > availableBelow && availableAbove > availableBelow) ||
		(side === "top" && popupRect.height > availableAbove && availableBelow > availableAbove)
	) {
		side = side === "bottom" ? "top" : "bottom";
	}

	const availableHeight = Math.max(
		0,
		side === "bottom" ? availableBelow : availableAbove,
	);
	const height = Math.min(popupRect.height, availableHeight);
	let left = rect.left;
	const isRtl = getComputedStyle(anchor).direction === "rtl";

	if (requestedAlignment === "center") {
		left = rect.left + (rect.width - popupRect.width) / 2;
	} else if ((requestedAlignment === "end") !== isRtl) {
		left = rect.right - popupRect.width;
	}

	const maxLeft = Math.max(padding, viewportWidth - padding - popupRect.width);
	left = Math.min(Math.max(left, padding), maxLeft);
	const top = side === "bottom"
		? Math.min(rect.bottom + gap, viewportHeight - padding - height)
		: Math.max(padding, rect.top - gap - height);

	popup.style.position = "fixed";
	popup.style.top = `${Math.round(top)}px`;
	popup.style.left = `${Math.round(left)}px`;
	popup.style.minWidth = `${Math.round(Math.min(rect.width, maxWidth))}px`;
	popup.style.maxHeight = `${Math.floor(availableHeight)}px`;
	popup.style.overflowY = "auto";
	popup.style.zIndex = "10000";
	popup.style.visibility = "visible";
	popup.dataset.placement = `${side}-${requestedAlignment}`;
}

/**
 * Parses a supported side/alignment placement, falling back to bottom-start.
 *
 * @param {string} placement
 * @returns {["top" | "bottom", "start" | "center" | "end"]}
 */
function parsePlacement(placement) {
	const [rawSide, rawAlignment] = String(placement || "bottom-start").split("-");
	const side = rawSide === "top" ? "top" : "bottom";
	const alignment = ["center", "end"].includes(rawAlignment)
		? rawAlignment
		: "start";
	
	return [side, alignment];
}
