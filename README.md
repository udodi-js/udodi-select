# Udodi Select

[![npm version](https://img.shields.io/npm/v/udodi-select.svg)](https://www.npmjs.com/package/udodi-select)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/udodi-select.svg?label=npm%20downloads)](https://www.npmjs.com/package/udodi-select)

Udodi Select is an accessible, consumer-styled single and multiple-select component for [Udodi](https://udodi.dev). It follows Udodi's component, template, binding, and lifecycle conventions and integrates with Udodi Forms.

The package includes interaction behavior, accessibility attributes, native form values, and anchored popup positioning, but no CSS. Your application controls the visual design.

## Installation

`udodi` is a peer dependency. Use Udodi `1.2.0` or a compatible newer `1.x` release. Forms integration uses the public `registerFormField()` API introduced in Udodi 1.2.0.

### CDN
```html
<script src="https://cdn.jsdelivr.net/npm/udodi@1.2.0/dist/index.global.js"></script>
<script src="https://cdn.jsdelivr.net/npm/udodi-select@1.0.3/dist/udodi-select.global.js"></script>
```
```javascript
const { UdodiSelect } = window.UdodiSelect;
const { bindProp, createComponent, html, render } = window.Udodi;
```

### Package Manager
```bash
npm install udodi udodi-select
```
```javascript
import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "udodi-select";
```

## Quick start

Mount point:

```html
<div id="app"></div>
```

Create and render a component:

```js
import { bindProp, createComponent, html, render } from "udodi";
import { UdodiSelect } from "udodi-select";

const CountryPicker = createComponent({
  state: () => ({
    countries: [
      { value: "ng", label: "Nigeria" },
      { value: "gh", label: "Ghana" },
    ],
    country: "",
  }),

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
      <p>Selected value: <span @text="country"></span></p>
    </section>
  `,
});

render(CountryPicker(), "#app");
```

In controlled mode, the parent owns `value` and must update it in `onChange`. Use `bindProp()` for props such as `value` and `options` that should track later changes to parent state.

## Features

- Single and multiple selection using string, number, or boolean values.
- Controlled and uncontrolled state.
- Search by option label and description.
- Clearable selections and removable tags in multiple mode.
- Option descriptions, images, and disabled states.
- Custom selected-value rendering in single-select mode.
- Udodi Forms validation, controller updates, and resets.
- Native form submission through `FormData`.
- Configurable popup placement with viewport collision handling.
- CSS customization through root classes, `popupClass`, and `data-part` hooks.

## Options and values

An option has a non-empty primitive `value` and a text `label`. The empty string is reserved for the unselected state, so option records with `value: ""` are ignored. `description`, `image`, and `disabled` are optional:

```js
{
  value: "ng",
  label: "Nigeria",
  description: "West Africa",
  image: "/images/flags/ng.svg",
  disabled: false,
}
```

Set `multiple: true` to select an array of values. Set `searchable: true` or `clearable: true` to enable those controls.

## Udodi Forms and FormData

Give the select a `name` and pass its Udodi Forms controller through `formController`. Use `validate` and `trigger` to configure validation:

```js
UdodiSelect({
  name: "country",
  options: bindProp(() => ctx.countries),
  value: bindProp(() => ctx.country),
  formController: bindProp(() => ctx.ud.forms.profile),
  required: true,
  validate: ctx.validateCountry,
  trigger: "live lazy submit",
  onChange: ctx.changeCountry,
  onFormValueChange: ctx.syncCountry,
})
```

`onChange(value, option)` reports user selections. In controlled mode, `onFormValueChange(value, { source })` synchronizes controller writes and resets with the parent state; `source` is `"controller"` or `"reset"`.

When `name` is set, selected values are submitted as hidden successful inputs and can be read with the standard `FormData` API:

```js
const selectedCountries = new FormData(formElement).getAll("country");
```

A cleared selection contributes no entry. Multiple selected values share the same field name. Disabled selects are omitted.

## Styling and popup placement

Udodi Select ships without a visual theme. Style the `.udodi-select` root and its `data-part` hooks. Use `popupClass` or the unique `[data-udodi-select-popup]` attribute to style the teleported popup; it is rendered outside the component root.

The default preferred popup placement is `bottom-start`. You can configure `placement`, `offset`, and `collisionPadding`. The popup flips when needed to fit the viewport and updates its position during scrolling and resizing. Avoid overriding its calculated positioning and overflow styles.

## Documentation

See the [Udodi Select documentation](https://udodi.dev/udodi-select/) for complete guides and API details:

- [Getting Started](https://udodi.dev/udodi-select/getting-started)
- [Options and Values](https://udodi.dev/udodi-select/options-and-values)
- [Udodi Forms](https://udodi.dev/udodi-select/forms)
- [Popup Placement](https://udodi.dev/udodi-select/popup-placement)
- [Styling](https://udodi.dev/udodi-select/styling)
- [Accessibility and Keyboard](https://udodi.dev/udodi-select/accessibility)
- [API Reference](https://udodi.dev/udodi-select/api)
- [Troubleshooting](https://udodi.dev/udodi-select/troubleshooting)

## Development

Use Node.js 24 and npm:

```sh
npm ci
npm run build
npm test
```

The test suite covers component behavior, Udodi Forms synchronization, native `FormData`, and package output. See [CONTRIBUTING.md](./CONTRIBUTING.md) for development and contribution guidelines.

## License

Udodi Select is licensed under the [MIT License](./LICENSE).

<p align="center">
  Made with ❤️ in Nigeria.
</p>
