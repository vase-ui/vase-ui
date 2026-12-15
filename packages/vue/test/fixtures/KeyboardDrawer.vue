<script setup lang="ts">
import { Drawer } from '../../src/drawer';
import KeyboardTouchTarget from './KeyboardTouchTarget.vue';

const { initialFocus = undefined } = defineProps<{
  content:
    | 'scroll'
    | 'textarea'
    | 'wrapped'
    | 'host'
    | 'wrapped pair'
    | 'no provider'
    | 'item'
    | 'fixed'
    | 'styled'
    | 'date'
    | 'action'
    | 'disabled'
    | 'disabled textarea'
    | 'disabled label'
    | 'ignore'
    | 'input'
    | 'nested'
    | 'pair'
    | 'scroll pair'
    | 'other'
    | 'short'
    | 'footer'
    | 'label'
    | 'label button'
    | 'editor'
    | 'editor span'
    | 'wrapper'
    | 'two scrolls'
    | 'clear'
    | 'short pair'
    | 'padded'
    | 'focused'
    | 'direct'
    | 'outside';
  scene?: { open: boolean };
  modal?: boolean;
  initialFocus?: boolean;
  portalDisabled?: boolean;
  to?: ShadowRoot;
  padded?: boolean;
  overflowAnchor?: boolean;
  host?: boolean;
  textarea?: boolean;
  lines?: number;
  association?: 'explicit' | 'implicit';
  onClick?: () => void;
}>();

const fixed = 'position: fixed; left: 0; top: calc(360px - var(--drawer-keyboard-inset, 0px))';
</script>

<template>
  <input v-if="content === 'outside'" data-testid="outside" type="text" />
  <Drawer.Root
    :open="content === 'direct' ? undefined : (scene?.open ?? true)"
    :default-open="content === 'direct'"
    :modal="modal"
  >
    <Drawer.Portal v-if="content === 'no provider'">
      <Drawer.Viewport>
        <Drawer.Popup>
          <Drawer.Content
            data-testid="scroll"
            class="padding-bottom-20"
            style="height: 420px; overflow-y: auto"
          >
            <div style="height: 900px" />
            <input data-testid="input" type="text" />
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
    <Drawer.VirtualKeyboardProvider v-else>
      <Drawer.Portal :disabled="portalDisabled" :to="to" :keep-mounted="content === 'direct'">
        <Drawer.Backdrop
          v-if="content === 'styled' || content === 'ignore'"
          data-testid="backdrop"
        />
        <Drawer.Viewport data-testid="viewport">
          <Drawer.Popup
            :data-testid="content === 'nested' ? 'parent-popup' : 'popup'"
            :initial-focus="initialFocus"
            :style="content === 'fixed' ? fixed : undefined"
          >
            <Drawer.Content
              v-if="
                content === 'scroll' ||
                content === 'item' ||
                content === 'scroll pair' ||
                content === 'footer'
              "
              data-testid="scroll"
              :class="{
                'padding-bottom-20': padded || content === 'item' || content === 'scroll pair',
              }"
              :style="{
                height: '420px',
                overflowY: 'auto',
                overflowAnchor: overflowAnchor ? 'auto' : undefined,
              }"
            >
              <input v-if="content === 'scroll pair'" data-testid="first" type="text" />
              <input v-if="content === 'item'" data-testid="input" type="text" />
              <div style="height: 900px" />
              <input v-if="content === 'scroll pair'" data-testid="second" type="text" />
              <button v-else-if="content === 'item'" data-testid="item" type="button" />
              <textarea v-else-if="content === 'footer'" data-testid="textarea" />
              <div v-else-if="host" data-testid="host" />
              <textarea v-else-if="textarea" data-testid="input" />
              <input v-else data-testid="input" type="text" />
            </Drawer.Content>
            <div
              v-else-if="content === 'textarea'"
              data-testid="scroll"
              style="height: 420px; overflow-y: auto; padding-bottom: 20px"
            >
              <div style="height: 300px" />
              <textarea
                data-testid="textarea"
                :value="lines ? 'line\n'.repeat(lines) : undefined"
              />
            </div>
            <div v-else-if="content === 'wrapped'"><input data-testid="input" type="text" /></div>
            <div v-else-if="content === 'host'" data-testid="host" />
            <div v-else-if="content === 'wrapped pair'">
              <input data-testid="input-a" type="text" />
              <input data-testid="input-b" type="text" />
            </div>
            <input
              v-else-if="content === 'styled'"
              data-testid="input"
              style="opacity: 0.5; transform: scale(1); transition: opacity 1s"
              type="text"
            />
            <input
              v-else-if="content === 'ignore'"
              data-testid="input"
              data-vase-ui-swipe-ignore
              type="text"
            />
            <input v-else-if="content === 'date'" data-testid="input" type="date" />
            <input v-else-if="content === 'disabled'" data-testid="input" type="text" disabled />
            <textarea v-else-if="content === 'disabled textarea'" data-testid="input" disabled />
            <template v-else-if="content === 'pair'">
              <input data-testid="first" type="text" />
              <input data-testid="second" type="text" />
            </template>
            <div
              v-else-if="content === 'short'"
              data-testid="scroll"
              style="height: 420px; overflow-y: auto"
            >
              <input data-testid="input" type="text" />
            </div>
            <template v-else-if="content === 'label'">
              <label data-testid="label" :for="association === 'explicit' ? 'note' : undefined">
                <span data-testid="label-text">Note</span>
                <input
                  v-if="association === 'implicit'"
                  data-testid="input"
                  id="note"
                  type="text"
                />
              </label>
              <input v-if="association === 'explicit'" data-testid="input" id="note" type="text" />
            </template>
            <template v-else-if="content === 'disabled label' || content === 'label button'">
              <label data-testid="label" for="note">Note</label>
              <input
                v-if="content === 'disabled label'"
                data-testid="input"
                id="note"
                type="text"
                disabled
              />
              <template v-else>
                <input data-testid="input" id="note" />
                <button data-testid="other" type="button">Other</button>
              </template>
            </template>
            <div v-else-if="content === 'editor'" data-testid="editor" contenteditable="true">
              Edit me
            </div>
            <div v-else-if="content === 'editor span'" data-testid="editor" contenteditable="true">
              <span data-testid="inner">Edit me</span>
            </div>
            <div v-else-if="content === 'wrapper'" data-testid="wrapper" style="padding: 20px">
              <input data-testid="input" type="text" />
            </div>
            <template v-else-if="content === 'two scrolls'">
              <div
                v-for="i in 2"
                :key="i"
                :data-testid="'scroll' + i"
                style="height: 200px; overflow-y: auto; padding-bottom: 10px"
              >
                <div style="height: 600px" />
                <input :data-testid="'input' + i" type="text" />
              </div>
            </template>
            <template v-else-if="content === 'short pair'">
              <div data-testid="scroll1" style="overflow-y: auto; padding-bottom: 10px">
                <input data-testid="input1" type="text" />
              </div>
              <div data-testid="scroll2" style="overflow-y: auto">
                <input data-testid="input2" type="text" />
              </div>
            </template>
            <div
              v-else-if="content === 'padded'"
              data-testid="scroll"
              style="overflow-y: auto; padding-bottom: 10px"
            >
              <input data-testid="input" type="text" />
            </div>
            <KeyboardTouchTarget
              v-else-if="content === 'focused' || content === 'direct'"
              :focus="content === 'focused'"
            />
            <input v-else-if="content === 'outside'" data-testid="inside" type="text" />
            <input v-else data-testid="input" type="text" />

            <div v-if="content === 'footer'"><input data-testid="footer-input" type="text" /></div>
            <button v-if="content === 'action'" data-testid="button" type="button">Action</button>
            <button v-if="content === 'other'" data-testid="other" type="button" />
            <button v-if="content === 'clear'" data-testid="clear" type="button">Clear</button>
            <button
              v-if="content === 'fixed'"
              data-testid="item"
              type="button"
              style="display: block; width: 200px; height: 40px"
              @click="onClick"
            >
              Select item
            </button>
            <Drawer.Close v-if="content === 'direct'">Close</Drawer.Close>
            <Drawer.Root v-if="content === 'nested'" open :modal="false">
              <Drawer.Portal>
                <Drawer.Viewport>
                  <Drawer.Popup><button type="button">Nested action</button></Drawer.Popup>
                </Drawer.Viewport>
              </Drawer.Portal>
            </Drawer.Root>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.VirtualKeyboardProvider>
  </Drawer.Root>
</template>
