---
order: 3
description: A guide to composing Vase UI components with your own Vue components.
---

# Composition

A guide to composing Vase UI components with your own Vue components.

## Composing custom components

A part renders one element. Two ways replace it:

- The `as` prop takes a tag or a component. The part gives it the attributes, the listeners and the content of its own element.
- The [`element` slot](#the-element-slot) gives full control: render your own element or component in it.

When a part has `as` and the `element` slot, the slot wins.

For example, a tab renders a `<button>`. The first tab of the sample gives a component to `as`. The second tab sets the `size` prop of the component, so it uses the slot.

<<< ../examples/composition/CustomTab.vue{9-14}

A part that is a native form control, another form element or an image has no `as`. Examples are `Input`, `NumberField.Input`, `Checkbox`, `Fieldset.Root`, `Field.Label` and `Avatar.Image`. Use the `element` slot.

The component needs one root element. Vue gives it the attributes. The part reads the exposed `element` or, by default, the root element. Expose `element` as a ref so that the part sees each change. For a Vapor component, see [Vapor mode](#vapor-mode).

With `as`, the part keeps its content and its own nodes, such as the hidden text of `Progress.Root`.

## Composing multiple components

To compose more than one part, nest the `element` slots. In this sample, `Tooltip.Trigger` renders `Dialog.Trigger`, which renders `Menu.Trigger`, which renders `MyButton`:

<<< ../examples/composition/NestedTriggers.vue{13-23}

## How attributes are merged

A part takes the props that it declares. It gives each other attribute and listener to its element, merged with its own by the rules of Vue:

- Vue joins the `class` values and merges the `style` values.
- Vue calls each listener.
- A name that you give to a part, in `aria-label` or `aria-labelledby`, replaces the name that the part has, such as the title of a dialog. An `aria-describedby` replaces its description. A blank value or `undefined` keeps the value of the part, and `null` removes that attribute. `Toast.Root` differs: `Toast.Title` wins over an `aria-label`.
- For each other attribute, the value that you give wins. A value of `undefined` or `null` also wins, and Vue then writes no attribute.

A part that writes its own id takes `id` as a prop. An `id` that is empty or holds only white space counts as no `id`, and the part keeps its own id.

In a `Field`, each control adds the ids of the descriptions and the errors of the field after the ids of your `aria-describedby`. With `null`, the control writes no `aria-describedby`.

Set a prop on the part, and not on the component in `as` or in the slot. For example, set `disabled` on `Toolbar.Button`: the toolbar then keeps the button in its keyboard navigation.

In the `element` slot, the attributes that you write beside `v-bind="props"` follow the same rules, in the order of the template: the later value wins. To merge in a script or a render function, use [`mergeProps`](https://vuejs.org/api/render-function.html#mergeprops) of Vue. It merges in the order of its arguments.

<<< ../examples/composition/MergedProps.vue{14-18,22-25}

The `<button>` gets:

- `class="menu-trigger toolbar-button"`.
- `style="color: red; padding: 4px;"`: the last argument wins.
- The two click listeners. `handleMenuClick` runs first, because it is in the first argument.

To stop an event before the part gets it, see [Stop a native event before a part gets it](/handbook/customization#stop-a-native-event-before-a-part-gets-it).

## Changing the default rendered element

The `as` prop also changes the tag of a part. For example, `Accordion.Header` renders an `<h3>`. The sample renders an `<h2>`, to fit the heading levels of the page:

<<< ../examples/composition/HeadingLevel.vue{8}

Each part renders the most applicable element. Change it only when you have a reason.

## The element slot

The `element` slot gets three props:

- `props`: the attributes, the listeners, the class and the style of the part, merged with yours. Bind them with `v-bind="props"`.
- `elementRef`: a function ref. Bind it with `:ref="elementRef"`, so that the part gets your element.
- `state`: the state of the part. Use it for a class, a style or the content.

The part does not render its default slot in the `element` slot. Put the content in your element.

<<< ../examples/composition/CustomTrigger.vue{9-11}

Your element can be a component: it exposes `element`, or its root element is the element of the part. For a router link, use the `custom` form of `RouterLink` or `NuxtLink`, and render a native `<a>` in the `element` slot. The [Navigation Menu](/components/navigation-menu) page shows this.

An element takes one `ref`. To keep the ref of the part and add one of your own, call `elementRef` in a function ref: `:ref="(element) => { elementRef(element); own = element }"`.

## Slots and template refs

Some parts give more slot props. `TimePicker.Item` gives `text`, its time in the locale of the picker:

<<< ../examples/composition/ElementSlotText.vue{10-14}

The `element` slot of `Slider.Thumb` gives its range input as `inputProps` and `inputRef`. Render the input in your element, or in another place:

<<< ../examples/composition/ThumbElementSlot.vue{10-14}

A template ref on a part gives the members that the part exposes. `element` is its DOM element, or `null` while the part renders no element. Some parts expose more, such as `close()` of `Menu.Root`.

## Wrap a part

Declare only your own props and events in a wrapper. Vue gives each attribute and listener that the wrapper does not declare to its root, the part. The part then keeps its default, or the value of its parent.

To type the props and the events of the part, extend its `Props` and `Emits` types with `/* @vue-ignore */`. The SFC compiler skips these types, so the wrapper declares no prop and no event at run time. The type check of the caller knows each prop, each `v-model` and each event of the part:

<<< ../examples/composition/MyDialog.vue{5-9}

A wrapper of a generic part, such as `Select.Root`, has the type parameters of the part. The value then keeps the type of the `v-model` of the caller:

<<< ../examples/composition/MySelect.vue{1,5-9}

Vue sets an absent Boolean prop to `false`, unless you give it a default. If you declare a Boolean prop of the part, give it the default `undefined`. Else the wrapper changes the part: `modal` of `Dialog.Root` becomes `false`, and `Accordion.Panel` ignores the `keepMounted` of its root. An explicit `false` still reaches the part.

<<< ../examples/composition/MyAccordionPanelDefaults.vue{11-14}

Do not bind an attribute that you declared and that can be `undefined`, such as `:type="type"` on `Button`. A value of `undefined` removes the `type="button"` of the part, and the button then submits its form. Leave the attribute undeclared, and Vue passes it on only when the caller gives it.

### Reka UI and shadcn-vue

The table lists the habits of Reka UI that have another form in Vase UI.

| Reka UI                                                                                     | Vase UI                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[data-state="open"]` and `[data-state="closed"]` on a popup or an overlay                  | A popup and a backdrop have no attribute for the open state. Put the part in a `<Transition>`, and style its classes. With `keepMounted`, the closed part has `[hidden]`. See [Animation](/handbook/animation).                                |
| `[data-state="open"]` on a trigger                                                          | `[aria-expanded="true"]` on a trigger with that attribute, such as a dialog, drawer, select or collapsible trigger. `[data-popup-open]` on a trigger with no `aria-expanded`, such as `Tooltip.Trigger` or `PreviewCard.Trigger`.              |
| `[data-state]` on another part, such as `checked` on a switch                               | The API reference of each part lists its selectors. `Switch` is a native input, so use `:checked`. `Collapsible.Root` has `[data-open]`.                                                                                                       |
| `forceMount` and `unmountOnHide`                                                            | `keepMounted`, on a `Portal` part such as `Dialog.Portal`, and on a panel such as `Collapsible.Panel`. See [Content that stays in the DOM](/handbook/animation#content-that-stays-in-the-dom).                                                 |
| `asChild`                                                                                   | The `as` prop, or the `element` slot. See [Composing custom components](#composing-custom-components).                                                                                                                                         |
| `Overlay` and `Content` parts                                                               | `Backdrop` and `Popup` parts. A popup at an anchor, such as that of a select, is a `Popup` in a `Positioner`.                                                                                                                                  |
| A `z-index` on the content of a popup                                                       | Give the `z-index` to the `Positioner`, or to the `Viewport` of a dialog or a drawer. See [Portals](/quick-start#portals).                                                                                                                     |
| `DrawerContent`                                                                             | `Drawer.Popup` in `Drawer.Viewport`. The viewport is necessary. `Drawer.Content` is an area in `Drawer.Popup` where a mouse selects text and starts no swipe.                                                                                  |
| `DrawerHandle`, the grab handle                                                             | Vase UI has no part for it. Put an element of your own in `Drawer.Popup`. `Drawer.Handle` is the class of the handle that `Drawer.createHandle()` makes, for [detached triggers](/components/drawer#detached-triggers).                        |
| `CalendarHeader` with `CalendarPrev`, `CalendarHeading` and `CalendarNext`                  | `Calendar.Caption` names one month, and it must be in `Calendar.Month`. `Calendar.PreviousButton` and `Calendar.NextButton` go in `Calendar.Root`, in or out of `Calendar.Month`. See the [anatomy of Calendar](/components/calendar#anatomy). |
| `Calendar` shows the days of the months around a month                                      | `Calendar` gives these days no button. Set `showOutsideDays` to show them.                                                                                                                                                                     |
| A press on the selected day of `Calendar` clears the value, unless `preventDeselect` is set | With a single value, a press on the selected day keeps the value.                                                                                                                                                                              |
| `weekdayFormat` of `Calendar` is `narrow` by default                                        | `format` of `Calendar.Weekday` is `short` by default.                                                                                                                                                                                          |
| Values of `@internationalized/date`                                                         | Values of `Temporal`. See [Dates and times](/handbook/dates-and-times).                                                                                                                                                                        |
| `thumbAlignment` of `Slider` is `contain` by default                                        | `thumbAlignment` is `center` by default, as in Base UI. At `min` and `max`, the center of the thumb is on the end of the control. `edge` keeps the thumb in the control. See [Thumb alignment](/components/slider#thumb-alignment).            |
| `useForwardPropsEmits` in a wrapper                                                         | Vue gives the part what the wrapper does not declare. The list below has the steps.                                                                                                                                                            |

A wrapper of a Reka UI part, such as a shadcn-vue component, declares the props and the emits of the part. It gives them to the part with `useForwardPropsEmits(props, emits)`. In Vase UI, Vue gives the part what the wrapper does not declare:

- `defineProps<DialogRootProps>()` becomes `defineProps<Props>()`, with `interface Props extends /* @vue-ignore */ DialogRootProps {}`.
- Vue does the Boolean casting only for a declared prop, so the undeclared props need no `useForwardProps`. Give a declared Boolean prop the default `undefined`.
- `defineEmits<DialogRootEmits>()` becomes `defineEmits<Emits>()`, with `interface Emits extends /* @vue-ignore */ DialogRootEmits {}`. Vue gives each listener to the part, so the wrapper needs no `useEmitAsProps`.
- `v-bind="forwarded"` is not necessary when the part is the root of the wrapper. Else, set `defineOptions({ inheritAttrs: false })` and write `v-bind="$attrs"` on the part.

## Portals, Transition and KeepAlive

A `Portal` part renders its content in a Vue [`<Teleport>`](https://vuejs.org/guide/built-ins/teleport.html), in another place of the document. While its popup is open, the portal of a popover, a menu, a select or a combobox can also render a visually hidden element in place. That element names the popup in `aria-owns`, so a screen reader reads the popup after its trigger. A `Portal` part has no root element, so an attribute on it reaches no element. Its props:

- `to`: the target, a CSS selector, an element or a shadow root. With no `to`, the target of the nearest portal above, else `<body>`. While `to` is `null`, such as a template ref before its mount, the portal renders nothing. A change of `to` moves the content.
- `disabled`: renders the content in its place, also on the server.
- `defer`: moves the content after the other content of the same update mounts.
- `keepMounted`: the closed popup stays in the DOM, with `hidden` and `inert`.

```vue-html
<Dialog.Portal to="#overlays">
  <Dialog.Popup>Account settings</Dialog.Popup>
</Dialog.Portal>
```

Put a `<Transition>` in the portal, around the part that it animates. See [Animation](/handbook/animation).

`KeepAlive` takes the elements of a held part out of the document. A part has no code for a hold:

- A held part gets no event.
- A held control has no form. It is not in the form data, it does not stop a submit, and a reset does not change it. When it returns, it has the same value and belongs to its form again.
- A toolbar moves its tab stop to an item that is in the document, so that <kbd>Tab</kbd> still reaches the toolbar.

## Vapor mode

Use Vue 3.6.0-rc.21 or later. With the `vapor` export condition, your app compiles the parts from `<script setup vapor>` files with its own Vue. Keep the same imports and types.

The package lists `typescript` as an optional peer dependency. For `vapor`, install version 5 or 6 as a dev dependency, even in a JavaScript app. The Vue compiler needs it to resolve the types that the parts import.

Use `createVaporApp` with a Vapor root component. The Vapor parts need no `vaporInteropPlugin` in this app.

Without the `vapor` condition, the package supplies virtual DOM parts. A Vapor app needs the plugin to render virtual DOM components such as these parts and `RouterLink`.

### Vite

Add `vapor` to the conditions of the client and the server in `vite.config.ts`. Let the Vue plugin compile the package on both sides.

```ts
import vue from '@vitejs/plugin-vue';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  resolve: { conditions: ['vapor', ...defaultClientConditions] },
  optimizeDeps: { exclude: ['@vase-ui/vue'] },
  ssr: {
    noExternal: ['@vase-ui/vue'],
    resolve: { conditions: ['vapor', ...defaultServerConditions] },
  },
});
```

### Nuxt

Use the same Vue version for Nuxt and your app. Otherwise, Nitro can ship a server renderer from Vue 3.5. With pnpm, set the override in `pnpm-workspace.yaml` to the Vue version of your app. Then run `pnpm install`.

```yaml
overrides:
  vue: '3.6.0-rc.21'
```

In `nuxt.config.ts`, enable Vapor. Set `vapor` in `vite.resolve.conditions` for the client and in `nitro.exportConditions` for the server. Nuxt uses the interop plugin for its virtual DOM app. The [Nuxt module](/quick-start#nuxt) registers the parts from the package.

```ts
export default defineNuxtConfig({
  vue: { vapor: true },
  modules: ['@vase-ui/vue/nuxt'],
  nitro: { exportConditions: ['vapor'] },
  vite: {
    resolve: { conditions: ['vapor', 'module', 'browser', 'development|production'] },
    optimizeDeps: { exclude: ['@vase-ui/vue'] },
    ssr: { noExternal: ['@vase-ui/vue'] },
  },
});
```

### Limits

- In a Vapor app without the interop plugin, `<Suspense>` needs support from Vue. See [the proposal for stable Suspense](https://github.com/vuejs/rfcs/pull/838).
- Without the plugin, use an `<a>` or a Vapor component for a link.
- In the `element` slot, bind `elementRef` with `:ref`. Vapor ignores a `ref` key in the object of `v-bind`.
- A Vapor component has no `$el`. For `as` or the `element` slot, expose a template ref to its root element with `defineExpose({ element })`. [useElement](/utils/use-element) gives the component its `element`.

### Labels

A label function needs the virtual DOM runtime whether it returns vnodes or text. In a Vapor app, install `vaporInteropPlugin` to use a label function.

In a pure Vapor app, use text for a plain label. For rich content, pass a Vapor component. The component gets no props.

- In Select and Combobox, use it for item labels and `Value` placeholders.
- In Toast, use it for `title`, `description` and `actionProps.children`.

You can also use a slot for other content, for example on `Select.Value` or `Combobox.Value`.

## Differences from Base UI

| Base UI                                                                    | Vase UI                                                                                                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render` with an element, such as `render={<h2 />}`                        | The `as` prop, with a tag or a component.                                                                                                               |
| `render` with a function of the props and the state                        | The `element` slot, with `props`, `elementRef` and `state`.                                                                                             |
| A component in `render` takes a `ref` and spreads its props on its element | A component in `as` or in the `element` slot gets the attributes as fallthrough attributes. It exposes `element`, else its root element is the element. |
| `ref` on a part gives its element                                          | A template ref on a part gives its exposed members. Read `element`.                                                                                     |
| `render` keeps the `ref` of each part that it merges                       | An element takes one `ref`. To keep the ref of the part, call `elementRef` in your function ref.                                                        |
| An empty `id` stays on the element in most parts                           | An `id` that is empty or holds only white space counts as no `id`. The part keeps its own id.                                                           |
| `mergeProps` and `mergePropsN`                                             | `mergeProps` of Vue: `import { mergeProps } from 'vue'`.                                                                                                |
| `useRender`                                                                | [useElement](/utils/use-element) and the `element` slot in your template.                                                                               |
| A `Portal` part renders a `<div>`                                          | A `Portal` part renders a `<Teleport>` and no element.                                                                                                  |
| `container` of a `Portal` part: an element, a shadow root or a ref         | `to`: a CSS selector, an element or a shadow root. With no `to`, the target of the nearest portal above, else `<body>`.                                 |
