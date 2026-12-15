---
order: 1
description: An unstyled Vue toast component that generates notifications.
---

<script setup lang="ts">
import ApiReference from '../.vitepress/components/ApiReference.vue';
import BaseUiDifferences from '../.vitepress/components/BaseUiDifferences.vue';
import DemoFrame from '../.vitepress/components/DemoFrame.vue';
import DemoSource from '../.vitepress/components/DemoSource.vue';
import DemoToastAnchored from '../demos/toast/anchored/css-modules/index.vue';
import DemoToastAnchoredTailwind from '../demos/toast/anchored/tailwind/index.vue';
import DemoToastCustom from '../demos/toast/custom/css-modules/index.vue';
import DemoToastDeduplicate from '../demos/toast/deduplicate/css-modules/index.vue';
import DemoToastHero from '../demos/toast/hero/css-modules/index.vue';
import DemoToastHeroTailwind from '../demos/toast/hero/tailwind/index.vue';
import DemoToastPosition from '../demos/toast/position/css-modules/index.vue';
import DemoToastPositionTailwind from '../demos/toast/position/tailwind/index.vue';
import DemoToastPromise from '../demos/toast/promise/css-modules/index.vue';
import DemoToastUndo from '../demos/toast/undo/css-modules/index.vue';
import DemoToastVaryingHeights from '../demos/toast/varying-heights/css-modules/index.vue';
</script>

# Toast

Generates toast notifications.

<DemoFrame>
  <DemoToastHero />
  <template #tailwind>
    <DemoToastHeroTailwind />
  </template>
</DemoFrame>

<DemoSource variant="css-modules">

::: code-group

<<< ../demos/toast/hero/css-modules/index.vue

<<< ../demos/toast/hero/css-modules/ToastButton.vue

<<< ../demos/toast/hero/css-modules/ToastList.vue

<<< ../demos/toast/hero/css-modules/index.module.css

:::

</DemoSource>

<DemoSource variant="tailwind">

::: code-group

<<< ../demos/toast/hero/tailwind/index.vue

<<< ../demos/toast/hero/tailwind/ToastButton.vue

<<< ../demos/toast/hero/tailwind/ToastList.vue

:::

</DemoSource>

## Anatomy

Import the component and assemble its parts:

<<< ./toast/Anatomy.vue

Give the `z-index` of the toasts to `Toast.Viewport`, or to `Toast.Positioner` for an anchored toast: see [Portals](/quick-start#portals).

## General usage

- `<Toast.Provider>` can be wrapped around your entire app, so that all toasts render in the same viewport.
- `Toast.useToastManager()` reads the toasts of the nearest `<Toast.Provider>`. Call it in a component inside the provider. Render a `Toast.Root` for each toast in a `<TransitionGroup>`, with `:key="toast.id"`.
- To change the element of a root or a positioner in the `<TransitionGroup>`, use `as`. With the `element` slot, the virtual DOM warns about the slot fragment in development.
- The viewport is a landmark region. Give it a name with `aria-label`, in the language of your page.
- <kbd>F6</kbd> moves the focus to the name inside the landmark region of the toast viewport, so that users can move between the toasts with the keyboard. A popup that holds the focus, such as a dialog or a popover, stays open for that move. Press <kbd>F6</kbd> again to move the focus back to where it was.
- <kbd>Esc</kbd> closes the toast that has the focus. After <kbd>F6</kbd>, <kbd>Esc</kbd> elsewhere in the viewport moves the focus back to where it was. A popup under the toasts, such as a dialog, stays open for that press.
- When a toast that has the keyboard focus closes, the focus moves to another toast. With no other toast, it goes back to the element that had it before <kbd>F6</kbd>, or before the focus came into the viewport. If that element cannot take the focus, the focus goes to `<body>`. A toast in its leave takes no focus.
- Add the `data-vase-ui-swipe-ignore` attribute to an element in a toast to stop the swipe to dismiss on that element. An interactive element does not start a swipe.
- The toasts stay in use under a modal popup, such as a dialog, and a screen reader announces them. A press on a toast does not close a dialog or a drawer under it with `modal` `true` or `'trap-focus'`. A popover, a menu, a select, a combobox, or a dialog or a drawer with `modal` `false` closes at that press.

## Global manager

To make a global toast manager, call `Toast.createToastManager()` and give the result to the `toastManager` prop of `<Toast.Provider>`. You can then add a toast from anywhere in the app, such as a function outside a component, and the same provider renders it.

The manager has the same `add`, `close`, `update` and `promise` methods as `Toast.useToastManager()`. It does not have the `toasts` list, because it is not in a component.

<<< ./toast/GlobalManager.vue

All server requests share a manager of a module. A server render does not subscribe the provider to its manager, so a toast of one request does not go to another request.

You can give one manager to more than one provider. Each provider then gets each toast of the manager. The `promise` method returns one promise for all the providers, so one handler handles its rejection.

## Stacking and animations

Use the `--toast-index` CSS variable for the stacking order of the toasts. The toast with the index 0 is at the front.

```css
.Toast {
  z-index: calc(1000 - var(--toast-index));
  transform: scale(calc(max(0, 1 - (var(--toast-index) * 0.1))));
}
```

The `--toast-offset-y` CSS variable gives the vertical offset of a toast when the toasts are positioned absolutely with a translation offset. Use it with the `data-expanded` attribute. The attribute is present while the pointer is on the viewport or the keyboard focus is in it.

```css
.Toast[data-expanded] {
  transform: translateY(var(--toast-offset-y));
}
```

While the stack is collapsed, clamp the height of each toast to the height of the frontmost toast with the `--toast-frontmost-height` CSS variable. Use `<Toast.Content>` to hide the content of the toasts behind it. The `data-behind` attribute marks the content behind the frontmost toast. Use it with the `data-expanded` attribute, so that the content fades in again when the viewport expands:

```css
.Toast {
  height: var(--toast-frontmost-height, var(--toast-height));
}

.ToastContent {
  transition: opacity 0.25s;
}

.ToastContent[data-behind] {
  opacity: 0;
}

.ToastContent[data-expanded] {
  opacity: 1;
}
```

The `--toast-swipe-movement-x` and `--toast-swipe-movement-y` CSS variables give the swipe movement of a toast. Use them in a translation offset.

```css
.Toast {
  transform: scale(calc(max(0, 1 - (var(--toast-index) * 0.1))))
    translateX(var(--toast-swipe-movement-x))
    translateY(calc(var(--toast-swipe-movement-y) + (var(--toast-index) * -20%)));
}
```

`<TransitionGroup>` gives the classes of the enter and the leave. The `data-swipe-direction` attribute gives the direction of the swipe that closed the toast. Use it in a translation offset in the leave.

```css
&.toast-enter-from {
  transform: translateY(150%);
}

&.toast-leave-to {
  opacity: 0;

  &[data-swipe-direction='up'] {
    transform: translateY(calc(var(--toast-swipe-movement-y) - 150%));
  }
  &[data-swipe-direction='down'] {
    transform: translateY(calc(var(--toast-swipe-movement-y) + 150%));
  }
  /* The examples calculate --offset-y from --toast-offset-y, --toast-index and the swipe movement. */
  &[data-swipe-direction='left'] {
    transform: translateX(calc(var(--toast-swipe-movement-x) - 150%)) translateY(var(--offset-y));
  }
  &[data-swipe-direction='right'] {
    transform: translateX(calc(var(--toast-swipe-movement-x) + 150%)) translateY(var(--offset-y));
  }
}
```

A toast over the `limit` of the provider stays mounted with the HTML `inert` attribute. A toast in its leave has it too, so `[inert]` matches both. `opacity: 0` with a fade is correct for both. `display: none`, `visibility: hidden` or `transition: none` on `[inert]`, or `:not([inert])` in a leave rule, stops or hides the leave. To style only a toast over the `limit`, bind a class from `toast.limited` on `Toast.Root`. Each toast moves to its place with its own transition, so the group needs no move class.

The `updateKey` property of a toast increases when the toast is updated or added again with its `id`. Use it to play an animation again: change the animation name with it. When the toast can mount again, you can also put it in the `key` of the root.

## Examples

### Anchored toasts

To anchor a toast to an element, render it in `<Toast.Positioner>` and give the element as `anchor` in the `positionerProps` option of `add`. Use this for feedback in context, such as a short "Copied" toast next to the button that copied the text.

<DemoFrame>
  <DemoToastAnchored />
  <template #tailwind>
    <DemoToastAnchoredTailwind />
  </template>
</DemoFrame>

<DemoSource variant="css-modules">

::: code-group

<<< ../demos/toast/anchored/css-modules/index.vue

<<< ../demos/toast/anchored/css-modules/AnchoredToasts.vue

<<< ../demos/toast/anchored/css-modules/CopyButton.vue

<<< ../demos/toast/anchored/css-modules/anchoredToastManager.ts

<<< ../demos/toast/anchored/css-modules/index.module.css

:::

</DemoSource>

<DemoSource variant="tailwind">

::: code-group

<<< ../demos/toast/anchored/tailwind/index.vue

<<< ../demos/toast/anchored/tailwind/AnchoredToasts.vue

<<< ../demos/toast/anchored/tailwind/CopyButton.vue

<<< ../demos/toast/anchored/tailwind/anchoredToastManager.ts

:::

</DemoSource>

A prop of `<Toast.Positioner>` wins over the same key of `positionerProps`. When neither of them sets a key, the positioner uses the default of that key: `'top'` for `side`, `'center'` for `align`, `0` for `sideOffset` and `alignOffset`, `5` for `arrowPadding` and `collisionPadding`, `'clipping-ancestors'` for `collisionBoundary`, `'absolute'` for `positionMethod`, and `false` for `sticky` and `disableAnchorTracking`.

Render the anchored toasts in a `<Toast.Provider>` of their own, apart from the stacked toasts. Make a global toast manager for each provider, so that the app can manage each kind of toast:

<<< ./toast/MixingManagers.vue

Each viewport is a landmark region. Give the viewport of the anchored toasts an `aria-label` of its own, such as "Anchored notifications". The positioner is the child of `<TransitionGroup>` and gets its classes. For a transition on the root in it, give `:duration` to the group.

### Custom position

Your own CSS sets the position of the toasts. To change the position, change the styles of `.Viewport` and `.Root`. A more general component can take a `data-position` attribute, and the CSS gives each value its position. This demo shows the toasts at the top center:

<DemoFrame>
  <DemoToastPosition />
  <template #tailwind>
    <DemoToastPositionTailwind />
  </template>
</DemoFrame>

<DemoSource variant="css-modules">

::: code-group

<<< ../demos/toast/position/css-modules/index.vue

<<< ../demos/toast/position/css-modules/ToastButton.vue

<<< ../demos/toast/position/css-modules/ToastList.vue

<<< ../demos/toast/position/css-modules/index.module.css

:::

</DemoSource>

<DemoSource variant="tailwind">

::: code-group

<<< ../demos/toast/position/tailwind/index.vue

<<< ../demos/toast/position/tailwind/ToastButton.vue

<<< ../demos/toast/position/tailwind/ToastList.vue

:::

</DemoSource>

### Undo action

The `actionProps` option of `add` gives the props of an action button in the toast. Use it to undo the action that the toast tells about.

<DemoFrame>
  <DemoToastUndo />
</DemoFrame>

::: code-group

<<< ../demos/toast/undo/css-modules/index.vue

<<< ../demos/toast/undo/css-modules/UndoForm.vue

<<< ../demos/toast/undo/css-modules/ToastList.vue

<<< ../demos/toast/undo/css-modules/index.module.css

:::

### Promise

An asynchronous toast has three states: `loading`, `success` and `error`. The `type` string of the toast has the name of the state, so a style can change with it. Each state also accepts an object of options of the toast. See [promise method](#promise-method).

<DemoFrame>
  <DemoToastPromise />
</DemoFrame>

::: code-group

<<< ../demos/toast/promise/css-modules/index.vue

<<< ../demos/toast/promise/css-modules/PromiseDemo.vue

<<< ../demos/toast/promise/css-modules/ToastList.vue

<<< ../demos/toast/promise/css-modules/index.module.css

:::

### Custom

To give a toast custom data, pass an object of your own type in the `data` option. The object can hold any data, functions also, and the template of the toast can read it.

<DemoFrame>
  <DemoToastCustom />
</DemoFrame>

::: code-group

<<< ../demos/toast/custom/css-modules/index.vue

<<< ../demos/toast/custom/css-modules/CustomToast.vue

<<< ../demos/toast/custom/css-modules/CustomToastData.ts

<<< ../demos/toast/custom/css-modules/ToastList.vue

<<< ../demos/toast/custom/css-modules/index.module.css

:::

### Deduplicated toast

When you add a toast again with the same `id`, its `updateKey` property increases, so that a custom template can play an animation again. This demo changes between two CSS animation names with `updateKey`. The same toast stays mounted, and the pulse plays again.

<DemoFrame>
  <DemoToastDeduplicate />
</DemoFrame>

::: code-group

<<< ../demos/toast/deduplicate/css-modules/index.vue

<<< ../demos/toast/deduplicate/css-modules/PulseToastButton.vue

<<< ../demos/toast/deduplicate/css-modules/ToastList.vue

<<< ../demos/toast/deduplicate/css-modules/index.module.css

:::

### Varying heights

To stack toasts of different heights, clamp the height of each toast to the height of the frontmost toast with the `--toast-frontmost-height` CSS variable. The `data-behind` attribute hides the content of the toasts behind it. Do not give `<Toast.Content>` the height of the root, such as `height: 100%`. A change of its height with the root stops the height transition of the root.

<DemoFrame>
  <DemoToastVaryingHeights />
</DemoFrame>

::: code-group

<<< ../demos/toast/varying-heights/css-modules/index.vue

<<< ../demos/toast/varying-heights/css-modules/ToastButton.vue

<<< ../demos/toast/varying-heights/css-modules/ToastList.vue

<<< ../demos/toast/varying-heights/css-modules/index.module.css

:::

## API reference

<ApiReference />

### createToastManager

Creates a toast manager for the `toastManager` prop of `<Toast.Provider>`. See [Global manager](#global-manager).

<ApiReference name="Toast.createToastManager" :heading-level="4" />

### useToastManager

Manages the toasts. Call it in `setup` of a component inside a `<Toast.Provider>`.

<<< ./toast/ManagerMethods.vue#usage{ts}

It returns `toasts`, a `ComputedRef` of the list of the open toasts. Read `toasts.value` in a script. A template unwraps a `toasts` that you destructure at the top level of `<script setup>`.

<ApiReference name="Toast.useToastManager" :heading-level="4" />

#### `add` method

Makes a toast and adds it to the list of toasts.

When you give an `id` that the list has, the toast with that id changes in place. The list gets no second toast.

It returns the `toastId`. Use it to update or close the toast later.

<<< ./toast/ManagerMethods.vue#add{ts}

<<< ./toast/AddToast.vue

The `title`, `description` and `actionProps.children` options accept text, a number, a component or a function that returns the content. The component gets no props. In [Vapor mode](/handbook/composition#labels), a label function needs `vaporInteropPlugin`.

Do not pass a vnode. A toast shows its title and description in the toast and in the announcement. A vnode that mounts two times on a hydrated page loses its components.

<<< ./toast/ManagerMethods.vue#label-function{ts}

In browse mode a screen reader can read the `title` and `description` of an open toast. While a high-priority toast has `aria-hidden`, a copy of these two options stays in the viewport with `aria-live="off"`. This copy omits slot content. A low-priority toast has the role `group` until the focus enters it, when its role is `dialog`.

With the focus outside the viewport, a separate message announces the `title` and the `description` together. The message has the priority of the toast. For a toast with the priority `high`, the message is an alert.

A screen reader announces such a toast again each time you add it again with its `id`, also when the text is the same. An `update` that changes no text does not announce it again. A screen reader announces a change of the text one time, also while a press keeps the focus in the toast. It does not announce an open toast again when the focus leaves the viewport or the toast. A root with `updateKey` in its `key` mounts again each time `updateKey` increases. While the focus is in the viewport, a screen reader then announces each update, and an add again with the same text two times.

Such a toast, its `<Toast.Action>` and its `<Toast.Close>` have no tab stop until the keyboard focus comes into the viewport or a press puts the focus in the toast. The viewport has the tab stop. When <kbd>Tab</kbd> moves the focus to the viewport, the viewport moves it to the first toast. When <kbd>Shift</kbd>+<kbd>Tab</kbd> moves the focus to the viewport from after it, the viewport moves it to the last toast. Put each control of such a toast in `<Toast.Action>` or `<Toast.Close>`, because another control keeps its own tab stop.

`<Toast.Title>` gives the toast its accessible name, and `<Toast.Description>` gives its description. A toast with no title gets its name from `<Toast.Description>`. To give such a toast another name, set `aria-label` on `<Toast.Root>`. A toast with no title and no description needs that `aria-label`.

#### `update` method

Changes the options of the toast.

<<< ./toast/ManagerMethods.vue#update{ts}

The options replace the values of the toast. Custom `data` is also replaced as a whole. To make the update from the current toast, pass a function. It gets the current toast and returns the options. Custom `data` is `undefined` when the toast has none yet:

<<< ./toast/ManagerMethods.vue#update-function{ts}

#### `close` method

Closes the toast. The toast goes from the list at once, and its element leaves in the `<TransitionGroup>`.

<<< ./toast/ManagerMethods.vue#close{ts}

To close all toasts, give no id:

<<< ./toast/ManagerMethods.vue#close-all{ts}

#### `promise` method

Makes an asynchronous toast with three states: `loading`, `success` and `error`.

<<< ./toast/ManagerMethods.vue#promise{ts}

It returns a promise. That promise resolves with the value of the given promise. When the given promise rejects, the toast gets the `error` state, and the returned promise rejects with the same reason. Handle that rejection with `.catch()`, or with `try` and `catch` around an `await`. Without a handler, the browser reports an unhandled rejection. The [Promise](#promise) demo handles it with `.catch()`.

The `loading` state accepts the options of the `add` method. The `success` and `error` states accept the options of the `update` method:

<<< ./toast/ManagerMethods.vue#promise-options{ts}

Give `loading.id` to update or close the toast with that id. An id that the list has updates that toast in place, and the list gets no second toast.

### Additional types

#### ToastObject

The `toast` prop of `<Toast.Root>` and each item of `toasts` have this type.

<ApiReference name="ToastObject" />

#### ToastManagerAddOptions

<ApiReference name="ToastManagerAddOptions" />

#### ToastManagerUpdateOptions

<ApiReference name="ToastManagerUpdateOptions" />

#### ToastManagerPromiseOptions

The options of the `promise` method.

<ApiReference name="ToastManagerPromiseOptions" />

#### ToastManagerPositionerProps

The props of `<Toast.Positioner>` in the `positionerProps` option of a toast.

<ApiReference name="ToastManagerPositionerProps" />

## Differences from Base UI

<BaseUiDifferences />
