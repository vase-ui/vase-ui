<script setup lang="ts">
import type { PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import NativeInputFocusedAtMount from './NativeInputFocusedAtMount.vue';

type Props = Record<string, unknown>;
type Scene = {
  /** The first dialog is in the page. */
  shown: boolean;
  open: boolean;
  portal: boolean;
  /** The popup part of the first dialog. */
  popup: boolean;
  /** A second dialog is in the popup of the first. */
  child: boolean;
  /** A new key replaces the popup of the second dialog. */
  childKey: number;
  /** The page has a field that gives itself the focus at its mount, or another open dialog. */
  next?: 'field' | 'dialog';
  set(name: 'shown' | 'child', value: boolean): void;
};

// Each dialog is open from its mount, and a close request removes it with its `open` still `true`.
defineProps({
  scene: { type: Object as PropType<Scene>, required: true },
  modal: { type: Boolean, default: true },
  popup: Object as PropType<Props>,
  /** The popup of the first dialog has a leave of 50 ms. */
  leave: Boolean,
  /** The portals render the two dialogs in place. */
  inPlace: Boolean,
  /** The `modal` of the second dialog, else the one of the first. */
  childModal: { type: Boolean, default: undefined },
});
</script>

<template>
  <button data-testid="opener" @click="scene.set('shown', true)">Open</button>
  <input data-testid="other" aria-label="Other" />
  <Dialog.Root
    v-if="scene.shown"
    :open="scene.open"
    :modal="modal"
    @update:open="scene.set('shown', false)"
  >
    <Dialog.Portal v-if="scene.portal" :disabled="inPlace">
      <Transition name="dialog-shown-open" :css="leave">
        <Dialog.Popup
          v-if="scene.popup"
          data-testid="popup"
          style="position: fixed; left: 200px; top: 100px"
          v-bind="popup"
        >
          <button data-testid="child-opener" @click="scene.set('child', true)">Open another</button>
          <Dialog.Root
            v-if="scene.child"
            open
            :modal="childModal ?? modal"
            @update:open="scene.set('child', false)"
          >
            <Dialog.Portal :disabled="inPlace">
              <Dialog.Popup
                :key="scene.childKey"
                data-testid="child-popup"
                style="position: fixed; left: 300px; top: 200px"
              >
                <button data-testid="child-button">Child</button>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </Dialog.Popup>
      </Transition>
    </Dialog.Portal>
  </Dialog.Root>
  <NativeInputFocusedAtMount v-if="scene.next === 'field'" data-testid="next" aria-label="Next" />
  <Dialog.Root v-if="scene.next === 'dialog'" default-open>
    <Dialog.Portal>
      <Dialog.Popup>
        <button data-testid="next">Next</button>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
</template>

<style>
.dialog-shown-open-leave-active {
  transition: opacity 50ms;
}

.dialog-shown-open-leave-to {
  opacity: 0;
}
</style>
