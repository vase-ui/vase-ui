<script setup lang="ts">
import { AlertDialog } from '@vase-ui/vue/alert-dialog';
import { Dialog } from '@vase-ui/vue/dialog';
import { Field } from '@vase-ui/vue/field';
import { Input } from '@vase-ui/vue/input';
import { Popover } from '@vase-ui/vue/popover';
import { PreviewCard } from '@vase-ui/vue/preview-card';

const props = defineProps<{ name: string; id: string; copies: string[] }>();

function blank(part: string) {
  return props.name === part ? { id: props.id } : {};
}
</script>

<template>
  <div>
    <template v-for="k in copies" :key="k">
      <Dialog.Root v-if="name.startsWith('Dialog.')" default-open :modal="false">
        <Dialog.Trigger v-bind="blank('Dialog.Trigger')">Open {{ k }}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup v-bind="blank('Dialog.Popup')" :data-testid="'popup' + k">
            <Dialog.Title v-bind="blank('Dialog.Title')">Title {{ k }}</Dialog.Title>
            <Dialog.Description v-bind="blank('Dialog.Description')"
              >Description {{ k }}</Dialog.Description
            >
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <AlertDialog.Root v-else-if="name === 'AlertDialog.Title'" default-open>
        <AlertDialog.Portal>
          <AlertDialog.Popup :data-testid="'popup' + k">
            <AlertDialog.Title :id="id">Title {{ k }}</AlertDialog.Title>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <Popover.Root v-else-if="name.startsWith('Popover.')" default-open>
        <Popover.Trigger v-bind="blank('Popover.Trigger')">Open {{ k }}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup v-bind="blank('Popover.Popup')" :data-testid="'popup' + k">
              <Popover.Title v-bind="blank('Popover.Title')">Title {{ k }}</Popover.Title>
              <Popover.Description v-bind="blank('Popover.Description')"
                >Description {{ k }}</Popover.Description
              >
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <PreviewCard.Root v-else-if="name === 'PreviewCard.Trigger'" default-open>
        <PreviewCard.Trigger href="#" :id="id">Link</PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner>
            <PreviewCard.Popup data-testid="ready">Card</PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
      <Field.Root v-else invalid>
        <Field.Label v-bind="blank('Field.Label')">Name {{ k }}</Field.Label>
        <Input v-bind="blank('Input')" :data-testid="'control' + k" />
        <Field.Description v-bind="blank('Field.Description')">Hint {{ k }}</Field.Description>
        <Field.Error v-bind="blank('Field.Error')">Wrong {{ k }}</Field.Error>
      </Field.Root>
    </template>
  </div>
</template>
