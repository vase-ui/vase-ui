import DialogBackdrop from './DialogBackdrop.vue';
import DialogClose from './DialogClose.vue';
import DialogDescription from './DialogDescription.vue';
import DialogPopup from './DialogPopup.vue';
import DialogPortal from './DialogPortal.vue';
import DialogRoot from './DialogRoot.vue';
import DialogTitle from './DialogTitle.vue';
import DialogTrigger from './DialogTrigger.vue';
import DialogViewport from './DialogViewport.vue';
import type * as T from './types';

export { createHandle, DialogHandle as Handle } from './root';

/**
 * Groups the parts of the dialog.
 * Renders no element.
 */
export const Root: typeof DialogRoot = DialogRoot;
export namespace Root {
  export type Props<Payload = unknown> = T.DialogRootProps<Payload>;
  export type Emits = T.DialogRootEmits;
  export type State = T.DialogRootState;
  export type ChangeEventReason = T.DialogRootChangeEventReason;
  export type ChangeEventDetails = T.DialogRootChangeEventDetails;
}

/**
 * A button that opens the dialog.
 * Renders a `<button>` element.
 * @selector `[aria-expanded="true"]` The dialog is open for this trigger.
 * @selector `:disabled` The trigger is a native button, and it or a fieldset around it is disabled.
 * @selector `[aria-disabled="true"]` The trigger is another element, and it is disabled.
 */
export const Trigger: typeof DialogTrigger = DialogTrigger;
export namespace Trigger {
  export type Props<Payload = unknown> = T.DialogTriggerProps<Payload>;
  export type State = T.DialogTriggerState;
}

/**
 * Moves its content to another place of the DOM, `<body>` by default.
 * Renders no element.
 */
export const Portal: typeof DialogPortal = DialogPortal;
export namespace Portal {
  export type Props = T.DialogPortalProps;
  export type State = T.DialogPortalState;
}

/**
 * An overlay under the popup.
 * Renders a `<div>` element.
 * @selector `[hidden]` The dialog is closed, and `keepMounted` of the portal keeps the backdrop in the DOM.
 */
export const Backdrop: typeof DialogBackdrop = DialogBackdrop;
export namespace Backdrop {
  export type Props = T.DialogBackdropProps;
  export type State = T.DialogBackdropState;
}

/**
 * A container that places the popup and scrolls it.
 * Renders a `<div>` element.
 * @selector `[hidden]` The dialog is closed, and `keepMounted` of the portal keeps the viewport in the DOM.
 * @selector `[data-nested]` The root of the dialog is inside a `Dialog.Root`, an `AlertDialog.Root` or a `Drawer.Root`.
 * @selector `[data-nested-dialog-open]` A dialog, an alert dialog or a drawer is open above this dialog.
 * @selector `:has(> .v-leave-active)` The popup leaves. Use the leave class of the `<Transition>` around the popup.
 */
export const Viewport: typeof DialogViewport = DialogViewport;
export namespace Viewport {
  export type Props = T.DialogViewportProps;
  export type State = T.DialogViewportState;
}

/**
 * The container of the content of the dialog.
 * Renders a `<div>` element.
 * @selector `[hidden]` The dialog is closed, and `keepMounted` of the portal keeps the popup in the DOM.
 * @selector `[data-nested]` The root of the dialog is inside a `Dialog.Root`, an `AlertDialog.Root` or a `Drawer.Root`.
 * @selector `[data-nested-dialog-open]` A dialog, an alert dialog or a drawer is open above this dialog.
 * @cssVariable `--nested-dialogs` The number of dialogs, alert dialogs and drawers that are open above this dialog.
 */
export const Popup: typeof DialogPopup = DialogPopup;
export namespace Popup {
  export type Props = T.DialogPopupProps;
  export type State = T.DialogPopupState;
}

/**
 * A heading that names the dialog.
 * Renders an `<h2>` element.
 */
export const Title: typeof DialogTitle = DialogTitle;
export namespace Title {
  export type Props = T.DialogTitleProps;
  export type State = T.DialogTitleState;
}

/**
 * A paragraph that describes the dialog.
 * Renders a `<p>` element.
 */
export const Description: typeof DialogDescription = DialogDescription;
export namespace Description {
  export type Props = T.DialogDescriptionProps;
  export type State = T.DialogDescriptionState;
}

/**
 * A button that closes the dialog.
 * Renders a `<button>` element.
 * @selector `:disabled` The button is a native button, and it or a fieldset around it is disabled.
 * @selector `[aria-disabled="true"]` The button is another element, and it is disabled.
 */
export const Close: typeof DialogClose = DialogClose;
export namespace Close {
  export type Props = T.DialogCloseProps;
  export type State = T.DialogCloseState;
}
