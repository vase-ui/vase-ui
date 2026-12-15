<script setup lang="ts">
import { revalidateLogic, FormApi, useField } from '@tanstack/vue-form';
import type { DeepKeys, ValidationError } from '@tanstack/vue-form';
import { onMounted, onScopeDispose, useTemplateRef } from 'vue';
import * as Autocomplete from '../../components/autocomplete';
import { Button } from '../../components/button';
import { Checkbox } from '../../components/checkbox';
import { CheckboxGroup } from '../../components/checkbox-group';
import * as Combobox from '../../components/combobox';
import * as Field from '../../components/field';
import * as Fieldset from '../../components/fieldset';
import { Input } from '../../components/input';
import * as NumberField from '../../components/number-field';
import { Radio } from '../../components/radio';
import { RadioGroup } from '../../components/radio-group';
import * as Select from '../../components/select';
import * as Slider from '../../components/slider';
import { Switch } from '../../components/switch';
import { useToastManager } from '../../components/toast';

interface FormValues {
  serverName: string;
  region: string | null;
  containerImage: string;
  serverType: string | null;
  numOfInstances: number | null;
  scalingThreshold: number[];
  storageType: 'ssd' | 'hdd';
  restartOnFailure: boolean;
  allowedNetworkProtocols: string[];
}

const defaultValues: FormValues = {
  serverName: '',
  region: null,
  containerImage: '',
  serverType: null,
  numOfInstances: null,
  scalingThreshold: [0.2, 0.8],
  storageType: 'ssd',
  restartOnFailure: true,
  allowedNetworkProtocols: [],
};

const requiredFields: (keyof FormValues)[] = [
  'serverName',
  'region',
  'containerImage',
  'serverType',
  'numOfInstances',
];

const toastManager = useToastManager();

const formElement = useTemplateRef('formElement');

const form = new FormApi({
  defaultValues,
  onSubmit: ({ value: formValues }) => {
    toastManager.add({
      title: 'Form submitted',
      description: 'The form contains these values:',
      data: formValues,
    });
  },
  onSubmitInvalid: () => {
    formElement.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  },
  validationLogic: revalidateLogic({
    mode: 'submit',
    modeAfterSubmission: 'change',
  }),
  validators: {
    onDynamic: ({ value: formValues }) => {
      const errors: Partial<Record<DeepKeys<FormValues>, ValidationError>> = {};

      for (const requiredField of requiredFields) {
        if (!formValues[requiredField]) {
          errors[requiredField] = 'This is a required field.';
        }
      }

      if (formValues.serverName && formValues.serverName.length < 3) {
        errors.serverName = 'At least 3 characters.';
      }

      return Object.keys(errors).length === 0 ? undefined : { form: errors, fields: errors };
    },
  },
});

onMounted(() => onScopeDispose(form.mount()));

const serverName = useField({ form, name: 'serverName' });
const region = useField({ form, name: 'region' });
const containerImage = useField({ form, name: 'containerImage' });
const serverType = useField({ form, name: 'serverType' });
const numOfInstances = useField({ form, name: 'numOfInstances' });
const scalingThreshold = useField({ form, name: 'scalingThreshold' });
const storageType = useField({ form, name: 'storageType' });
const restartOnFailure = useField({ form, name: 'restartOnFailure' });
const allowedNetworkProtocols = useField({ form, name: 'allowedNetworkProtocols' });

function cartesian(...arrays: string[][]): string[][] {
  return arrays.reduce<string[][]>(
    (acc, curr) => acc.flatMap((a) => curr.map((b) => [...a, b])),
    [[]],
  );
}

const REGIONS = cartesian(['us', 'eu', 'ap'], ['central', 'east', 'west'], ['1', '2', '3']).map(
  (part) => part.join('-'),
);

interface Image {
  url: string;
  name: string;
}

const IMAGES: Image[] = [
  'nginx:1.29-alpine',
  'node:22-slim',
  'postgres:18',
  'redis:8.2.2-alpine',
].map((name) => ({ url: `docker.io/library/${name}`, name }));

const storageTypes = ['ssd', 'hdd'];

const protocols = ['http', 'https', 'ssh'];

const SERVER_TYPES = [
  { label: 'Select server type', value: null },
  ...cartesian(['t', 'm'], ['1', '2'], ['small', 'medium', 'large']).map((part) => {
    const value = part.join('.').replace('.', '');
    return { label: value, value };
  }),
];

// The input of a slider thumb has the focus, and `blur` does not bubble. The thumbs thus listen
// to `focusout`.

const popupHiddenClass = 'scale-[0.98] opacity-0';
</script>

<template>
  <form
    ref="formElement"
    aria-label="Launch new cloud server with TanStack Form"
    novalidate
    class="flex w-full max-w-3xs flex-col gap-5 sm:max-w-[20rem]"
    @submit.prevent="form.handleSubmit()"
  >
    <Field.Root
      :name="serverName.api.name"
      :invalid="!serverName.state.meta.isValid"
      :dirty="serverName.state.meta.isDirty"
      :touched="serverName.state.meta.isTouched"
    >
      <Field.Label>Server name</Field.Label>
      <Input
        :model-value="serverName.state.value"
        placeholder="e.g. api-server-01"
        @value-change="serverName.api.handleChange"
        @blur="serverName.api.handleBlur"
      />
      <Field.Description>Must be 3 or more characters long</Field.Description>
      <Field.Error>
        {{ serverName.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="region.api.name"
      :invalid="!region.state.meta.isValid"
      :dirty="region.state.meta.isDirty"
      :touched="region.state.meta.isTouched"
    >
      <Combobox.Root
        :items="REGIONS"
        :model-value="region.state.value"
        @value-change="region.api.handleChange"
      >
        <div class="relative text-sm leading-5 font-bold text-neutral-950 dark:text-white">
          <Field.Label class="mb-1 block">Region</Field.Label>
          <Combobox.InputGroup>
            <template #element="{ props: attrs, elementRef: setElement }">
              <div v-bind="attrs" :ref="setElement">
                <Combobox.Input placeholder="e.g. eu-central-1" @blur="region.api.handleBlur" />
                <div
                  class="absolute right-0 bottom-0 inline-flex h-full items-center justify-center text-neutral-500 dark:text-neutral-400"
                >
                  <Combobox.Clear />
                  <Combobox.Trigger>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      style="display: block"
                      fill="currentColor"
                    >
                      <path d="M12 6H4l4 4.5z" />
                    </svg>
                  </Combobox.Trigger>
                </div>
              </div>
            </template>
          </Combobox.InputGroup>
        </div>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.Empty>No matches</Combobox.Empty>
              <Combobox.List>
                <template #item="{ item }">
                  <Combobox.Item v-slot="{ state }" :value="item">
                    <span v-if="state.selected" class="col-start-1">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        style="display: block"
                        fill="none"
                        stroke="currentColor"
                      >
                        <path d="m2.5 8.5 4 4 7-9" />
                      </svg>
                    </span>
                    <span class="col-start-2">{{ item }}</span>
                  </Combobox.Item>
                </template>
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <Field.Error>
        {{ region.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="containerImage.api.name"
      :invalid="!containerImage.state.meta.isValid"
      :dirty="containerImage.state.meta.isDirty"
      :touched="containerImage.state.meta.isTouched"
    >
      <Autocomplete.Root
        :items="IMAGES"
        mode="both"
        :model-value="containerImage.state.value"
        :item-to-string-value="(itemValue: Image) => itemValue.url"
        @value-change="containerImage.api.handleChange"
      >
        <Field.Label>Container image</Field.Label>
        <Autocomplete.Input
          placeholder="e.g. docker.io/library/node:latest"
          @blur="containerImage.api.handleBlur"
        />
        <Field.Description>Enter a registry URL with optional tags</Field.Description>
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List>
                <template #item="{ item }">
                  <Autocomplete.Item :value="item">
                    <span>{{ item.name }}</span>
                    <span class="font-mono whitespace-nowrap text-xs opacity-80">{{
                      item.url
                    }}</span>
                  </Autocomplete.Item>
                </template>
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <Field.Error>
        {{ containerImage.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="serverType.api.name"
      :invalid="!serverType.state.meta.isValid"
      :dirty="serverType.state.meta.isDirty"
      :touched="serverType.state.meta.isTouched"
    >
      <Select.Root
        :items="SERVER_TYPES"
        :model-value="serverType.state.value"
        @value-change="serverType.api.handleChange"
      >
        <div class="w-fit space-y-1">
          <Select.Label>Server type</Select.Label>
          <Select.Trigger class="w-48" @blur="serverType.api.handleBlur">
            <Select.Value />
            <Select.Icon>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                style="display: block"
                fill="currentColor"
              >
                <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
              </svg>
            </Select.Icon>
          </Select.Trigger>
        </div>
        <Select.Portal>
          <Select.Positioner>
            <Transition :enter-from-class="popupHiddenClass" :leave-to-class="popupHiddenClass">
              <Select.Popup>
                <Select.ScrollUpArrow />
                <Select.List>
                  <Select.Item
                    v-for="{ label, value } in SERVER_TYPES"
                    :key="label"
                    :value="value"
                    v-slot="{ state }"
                  >
                    <span v-if="state.selected" class="col-start-1">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        style="display: block"
                        fill="none"
                        stroke="currentColor"
                      >
                        <path d="m2.5 8.5 4 4 7-9" />
                      </svg>
                    </span>
                    <Select.ItemText>{{ label }}</Select.ItemText>
                  </Select.Item>
                </Select.List>
                <Select.ScrollDownArrow />
              </Select.Popup>
            </Transition>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Field.Error>
        {{ serverType.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="numOfInstances.api.name"
      :invalid="!numOfInstances.state.meta.isValid"
      :dirty="numOfInstances.state.meta.isDirty"
      :touched="numOfInstances.state.meta.isTouched"
    >
      <NumberField.Root
        :model-value="numOfInstances.state.value"
        :min="1"
        :max="64"
        @value-change="numOfInstances.api.handleChange"
      >
        <Field.Label>Number of instances</Field.Label>
        <NumberField.Group>
          <NumberField.Decrement aria-label="Decrease">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              style="display: block"
              fill="none"
              stroke="currentColor"
              stroke-linecap="square"
              stroke-linejoin="round"
            >
              <path d="M1.5 8h13" />
            </svg>
          </NumberField.Decrement>
          <NumberField.Input @blur="numOfInstances.api.handleBlur" />
          <NumberField.Increment aria-label="Increase">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              style="display: block"
              fill="none"
              stroke="currentColor"
              stroke-linecap="square"
              stroke-linejoin="round"
            >
              <path d="M1.5 8h13M8 14.5v-13" />
            </svg>
          </NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
      <Field.Error>
        {{ numOfInstances.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="scalingThreshold.api.name"
      :invalid="!scalingThreshold.state.meta.isValid"
      :dirty="scalingThreshold.state.meta.isDirty"
      :touched="scalingThreshold.state.meta.isTouched"
    >
      <Fieldset.Root>
        <template #element="{ props, elementRef }">
          <Slider.Root
            v-bind="props"
            :ref="elementRef"
            :model-value="scalingThreshold.state.value"
            thumb-alignment="edge"
            :min="0"
            :max="1"
            :step="0.01"
            :format="{ style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 0 }"
            class="w-full gap-y-2"
            @value-change="scalingThreshold.api.handleChange"
            @value-committed="scalingThreshold.api.handleChange"
          >
            <Fieldset.Legend>Scaling threshold</Fieldset.Legend>
            <Slider.Value class="col-start-2 text-end" />
            <Slider.Control>
              <Slider.Track>
                <Slider.Indicator />
                <Slider.Thumb
                  :index="0"
                  aria-label="Minimum threshold"
                  @focusout="scalingThreshold.api.handleBlur"
                />
                <Slider.Thumb
                  :index="1"
                  aria-label="Maximum threshold"
                  @focusout="scalingThreshold.api.handleBlur"
                />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
        </template>
      </Fieldset.Root>
      <Field.Error>
        {{ scalingThreshold.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="storageType.api.name"
      :invalid="!storageType.state.meta.isValid"
      :dirty="storageType.state.meta.isDirty"
      :touched="storageType.state.meta.isTouched"
    >
      <Fieldset.Root>
        <template #element="{ props, elementRef }">
          <RadioGroup
            v-bind="props"
            :ref="elementRef"
            :model-value="storageType.state.value"
            class="gap-4"
            @value-change="storageType.api.handleChange"
          >
            <Fieldset.Legend class="-mt-px">Storage type</Fieldset.Legend>
            <Field.Item v-for="type in storageTypes" :key="type">
              <Field.Label class="uppercase">
                <Radio :value="type" />
                {{ type }}
              </Field.Label>
            </Field.Item>
          </RadioGroup>
        </template>
      </Fieldset.Root>
      <Field.Error>
        {{ storageType.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="restartOnFailure.api.name"
      :invalid="!restartOnFailure.state.meta.isValid"
      :dirty="restartOnFailure.state.meta.isDirty"
      :touched="restartOnFailure.state.meta.isTouched"
    >
      <Field.Label class="gap-2">
        Restart on failure
        <span class="relative flex shrink-0"
          ><Switch
            :model-value="restartOnFailure.state.value"
            @checked-change="restartOnFailure.api.handleChange"
            @blur="restartOnFailure.api.handleBlur" /><span
            class="pointer-events-none absolute top-[0.1875rem] left-[0.1875rem] size-3.5 bg-neutral-950 transition-[translate,background-color] duration-150 ease-[ease] peer-checked:translate-x-4 peer-checked:bg-white dark:bg-white dark:peer-checked:bg-neutral-950"
        /></span>
      </Field.Label>
      <Field.Error>
        {{ restartOnFailure.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Field.Root
      :name="allowedNetworkProtocols.api.name"
      :invalid="!allowedNetworkProtocols.state.meta.isValid"
      :dirty="allowedNetworkProtocols.state.meta.isDirty"
      :touched="allowedNetworkProtocols.state.meta.isTouched"
    >
      <Fieldset.Root>
        <template #element="{ props, elementRef }">
          <CheckboxGroup
            v-bind="props"
            :ref="elementRef"
            :model-value="allowedNetworkProtocols.state.value"
            @value-change="allowedNetworkProtocols.api.handleChange"
          >
            <template #element="{ props: attrs, elementRef: setElement }">
              <div v-bind="attrs" :ref="setElement">
                <Fieldset.Legend class="mb-2">Allowed network protocols</Fieldset.Legend>
                <div class="flex gap-4">
                  <Field.Item v-for="protocol in protocols" :key="protocol">
                    <Field.Label class="uppercase">
                      <span class="relative flex shrink-0"
                        ><Checkbox
                          :value="protocol"
                          @blur="allowedNetworkProtocols.api.handleBlur" /><svg
                          class="pointer-events-none absolute inset-0 hidden text-white peer-checked:block dark:text-neutral-950"
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          style="display: block"
                          fill="none"
                          stroke="currentColor"
                        >
                          <path d="m2.5 8.5 4 4 7-9" /></svg
                      ></span>
                      {{ protocol }}
                    </Field.Label>
                  </Field.Item>
                </div>
              </div>
            </template>
          </CheckboxGroup>
        </template>
      </Fieldset.Root>
      <Field.Error>
        {{ allowedNetworkProtocols.state.meta.errors.join(',') }}
      </Field.Error>
    </Field.Root>

    <Button type="submit" class="mt-3">Launch server</Button>
  </form>
</template>
