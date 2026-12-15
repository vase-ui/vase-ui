import { Combobox } from '@vase-ui/vue/combobox';
import ClearWrapper from './ComboboxClear.vue';
import PopupWrapper from './ComboboxPopup.vue';
import EmptyWrapper from './ComboboxEmpty.vue';
import { withProps } from './withProps';

export const Root = Combobox.Root;

export const Input = withProps(Combobox.Input, {
  class:
    'h-full w-full border-0 bg-white pl-2 text-sm any-pointer-coarse:text-base font-normal text-neutral-950 outline-none placeholder:text-neutral-500 dark:bg-neutral-950 dark:text-white dark:placeholder:text-neutral-400',
});

export const InputGroup = withProps(Combobox.InputGroup, {
  class:
    'relative h-8 w-64 border border-neutral-950 bg-white focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-neutral-950 dark:focus-within:outline-white dark:border-white dark:bg-neutral-950 [&>input]:pr-[2.5rem] has-[.combobox-clear]:[&>input]:pr-[calc(0.5rem+2rem*2)]',
});

export const Clear = ClearWrapper as unknown as typeof Combobox.Clear;

export const Trigger = withProps(Combobox.Trigger, {
  class:
    'flex h-full w-6 items-center justify-center border-0 bg-transparent p-0 text-neutral-950 dark:text-white',
});

export const Portal = Combobox.Portal;

export const Positioner = withProps(Combobox.Positioner, { class: 'outline-none', sideOffset: 4 });

export const Popup = PopupWrapper as unknown as typeof Combobox.Popup;

export const Empty = EmptyWrapper as unknown as typeof Combobox.Empty;

export const List = withProps(Combobox.List, {
  class:
    'outline-0 overflow-y-auto scroll-py-[0.25rem] py-1 overscroll-contain max-h-[min(22.5rem,var(--available-height))] data-empty:p-0',
});

export const Item = withProps(Combobox.Item, {
  class:
    'grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 p-2 text-sm leading-4 outline-none select-none data-highlighted:relative data-highlighted:z-0 data-highlighted:text-white data-highlighted:before:absolute data-highlighted:before:inset-0 data-highlighted:before:z-[-1] data-highlighted:before:bg-neutral-950 dark:data-highlighted:text-neutral-950 dark:data-highlighted:before:bg-white',
});
