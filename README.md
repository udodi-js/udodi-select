# Udodi Select

[![npm version](https://img.shields.io/npm/v/udodi-select.svg)](https://www.npmjs.com/package/udodi-select)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/udodi-select.svg?label=npm%20downloads)](https://www.npmjs.com/package/udodi-select)

Udodi Select is an accessible, consumer-styled single- and multiple-select component for [Udodi](https://udodi.dev). It uses Udodi's component, template, binding, and lifecycle APIs, integrates with Udodi Forms, and positions its popup against the trigger. The package ships no visual theme; your application owns the CSS.

## Installation

```sh
npm install udodi udodi-select
```

`udodi` is a peer dependency (`^1.2.0`). Udodi Forms integration uses the public `registerFormField()` API available from Udodi 1.2.0.

## Quick start

Add a mount point to the page:

```html
<div id="app"></div>
```

Create a component and render it:

```js
import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "udodi-select";

const CountryPicker = createComponent({
  name: "CountryPicker",

  state() {
    return {
      countries: [
        { value: "ng", label: "Nigeria", description: "West Africa" },
        { value: "gh", label: "Ghana", description: "West Africa" },
        { value: "ke", label: "Kenya", description: "East Africa" },
      ],
      country: "",
    };
  },

  methods: {
    selectCountry(value) {
      this.country = value;
    },
  },

  template: (ctx) => html`
    <section>
      <span>Country</span>
      ${UdodiSelect({
        id: "country",
        ariaLabel: "Country",
        options: bindProp(() => ctx.countries),
        value: bindProp(() => ctx.country),
        placeholder: "Choose a country",
        searchable: true,
        clearable: true,
        onChange: ctx.selectCountry,
      })}
      <p>Selected code: <span @text="country"></span></p>
    </section>
  `,
});

render(CountryPicker(), "#app");
```

`value` is controlled by the parent. The `onChange` method writes a user selection back to the bound state. Use `bindProp()` for props such as `value` and `options` that should reflect later state changes. `ariaLabel` names the internal combobox trigger; the root `id` does not automatically connect an external `<label>` to that button.

## Options and selection

Each option has a primitive value and a text label. Descriptions and images are optional, and individual options can be disabled:

```js
{
  value: "ng",                 // string, number, or boolean
  label: "Nigeria",
  description: "West Africa",
  image: "/images/flags/ng.svg", // relative, http, or https URL
  disabled: false,
}
```

Labels and descriptions render as text. Unsupported image URL schemes are omitted. Duplicate values after the first and malformed option records are ignored. Udodi Select does not mutate option records or supplied value arrays.

- **Controlled:** Supply `value`; update the parent's bound value in `onChange(value, option)`.
- **Uncontrolled:** Omit `value`; optionally use `defaultValue` to initialize selection. Later `defaultValue` changes do not reset it.
- **Multiple:** Set `multiple: true` and use an array value. Selected options appear as removable tags; toggling an option reports a new array.
- **Searchable:** Set `searchable: true` to filter locally by option label and description.
- **Clearable:** Set `clearable: true` to display a clear button when selected.
- **Disabled:** Set `disabled: true` to prevent interaction and omit the field from `FormData`.

User selection calls `onChange`. In single mode, clearing calls `onChange(null, null)`; in multiple mode it calls `onChange([], null)`. Form controller updates and resets are reported separately through `onFormValueChange`.

## Udodi Forms

Give the select a `name`, bind the parent form controller, and supply a validator. In controlled mode, `onFormValueChange` synchronizes controller writes and resets with parent state:

```js
import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "udodi-select";

const ProfileForm = createComponent({
  state: () => ({
    countries: [{ value: "ng", label: "Nigeria" }],
    country: "",
  }),

  methods: {
    validateCountry(value) {
      return value ? true : "Choose a country";
    },
    changeCountry(value) {
      this.country = value;
    },
    syncCountry(value) {
      this.country = value;
    },
    save() {
      // Udodi runs registered field validation before this method.
    },
  },

  template: (ctx) => html`
    <form @form="profile" @submit="save">
      <span>Country</span>
      ${UdodiSelect({
        name: "country",
        ariaLabel: "Country",
        options: bindProp(() => ctx.countries),
        value: bindProp(() => ctx.country),
        formController: bindProp(() => ctx.ud.forms.profile),
        invalid: bindProp(() => Boolean(ctx.ud.forms.profile?.errors.country)),
        required: true,
        validate: ctx.validateCountry,
        trigger: "live lazy submit",
        onChange: ctx.changeCountry,
        onFormValueChange: ctx.syncCountry,
      })}
      <p @text="ud.forms.profile.errors.country"></p>
      <button type="submit">Save</button>
    </form>
  `,
});

render(ProfileForm(), "#app");
```

`onChange` is for user interaction. `onFormValueChange(value, { source })` handles controller writes and resets, where `source` is `"controller"` or `"reset"`; it does not call `onChange`. Keep it connected to the state used by the controlled `value` prop.

`trigger` accepts `live`, `lazy`, and `submit`, alone or separated by spaces. If `required: true` is set without `validate`, the select uses a built-in empty-value validator. A custom validator takes precedence.

### Native FormData

When `name` is set, the component renders a hidden successful input for each selected primitive value. A cleared selection contributes no entry. Disabled selects are omitted. In multiple mode, values share the same name:

```js
const countries = new FormData(formElement).getAll("country");
```

## Popup placement

The popup is teleported to Udodi's overlay root, then anchored to the trigger with fixed viewport coordinates. Its default preferred placement is `bottom-start`. Supported placements are `bottom-start`, `bottom`, `bottom-end`, `top-start`, `top`, and `top-end`.

```js
UdodiSelect({
  options,
  placement: "top-start",
  offset: 8,            // gap from trigger; default 4px
  collisionPadding: 12, // viewport edge spacing; default 8px
});
```

If the popup does not fit on the preferred side and there is more room on the opposite side, it flips. Its height is limited to available space and it updates position during scrolling and viewport or element resizing. The final placement is reflected by `data-placement` on the popup.

Because the popup is teleported outside the root element, use global selectors to style it; `.udodi-select [data-part="popup"]` will not match.

## Styling hooks

Udodi Select includes no CSS. The root has class `udodi-select`; pass `class` to add another root class. Internal elements expose these `data-part` hooks:

`root`, `tags`, `tag`, `tag-label`, `tag-remove`, `trigger`, `value`, `clear`, `popup`, `search`, `listbox`, `option`, `option-image`, `option-label`, `option-description`, `empty`, and `form-value`.

The root exposes `data-open`, `data-disabled`, `data-invalid`, and `data-multiple`. Options expose `data-active`, `data-selected`, and `data-disabled`.

```css
.udodi-select [data-part="trigger"] {
  min-height: 2.75rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #9ca3af;
  border-radius: 0.375rem;
  background: white;
  font: inherit;
}

.udodi-select [data-part="trigger"]:focus-visible {
  outline: 3px solid #93c5fd;
  outline-offset: 2px;
}

[data-part="popup"] {
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  background: white;
  box-shadow: 0 12px 28px rgb(0 0 0 / 0.16);
}

.udodi-select [data-part="option"][data-active="true"] {
  background: #eff6ff;
}
```

Avoid overriding the popup's calculated `position`, `top`, `left`, `max-height`, or `overflow-y` if you want anchored collision placement to work.

## Keyboard interaction

- Arrow Up and Arrow Down open the list and move through enabled visible options.
- Home and End move to the first and last enabled visible option.
- Enter or Space opens the list or selects the active option.
- Escape closes the list and returns focus to the trigger.
- When searchable, typing opens the list and filters by label and description.

Disabled options cannot be selected and are skipped by keyboard navigation. In multiple mode, toggling an option keeps the list open; tags have their own remove buttons.

## Full documentation

The complete guide is hosted on [udodi.dev](https://udodi.dev/udodi-select/):

- [Overview](https://udodi.dev/udodi-select/)
- [Getting Started](https://udodi.dev/udodi-select/getting-started)
- [Options and Values](https://udodi.dev/udodi-select/options-and-values)
- [Udodi Forms](https://udodi.dev/udodi-select/forms)
- [Popup Placement](https://udodi.dev/udodi-select/popup-placement)
- [Styling](https://udodi.dev/udodi-select/styling)
- [Accessibility and Keyboard](https://udodi.dev/udodi-select/accessibility)
- [API Reference](https://udodi.dev/udodi-select/api)
- [Troubleshooting](https://udodi.dev/udodi-select/troubleshooting)

## Development

Use Node.js 24 and npm, matching the repository's CI environment. Clone the repository, install dependencies from the lockfile, and build the package:

```sh
npm ci
npm run build
```

The build bundles the ESM entry point, copies the public declarations and package files into `dist/`, and validates package exports. See [CONTRIBUTING.md](./CONTRIBUTING.md) for project layout and implementation guidelines.

## Testing

Run the test suite with:

```sh
npm test
```

The `pretest` lifecycle builds the package before Vitest runs. Tests cover component behavior, Udodi Forms synchronization, native `FormData`, and package output.

## Contributing

Bug reports, fixes, tests, and documentation improvements are welcome. Please read the [contribution guide](./CONTRIBUTING.md) for development setup, branch and pull request expectations, and release policy. For usage and API details, see the [full documentation](https://udodi.dev/udodi-select/).

## License

Udodi Select is open-source software licensed under the terms of the [MIT License](https://github.com/udodi-js/udodi/blob/main/LICENSE).

<p align="center">
  Made with ❤️ in Nigeria.
</p>
