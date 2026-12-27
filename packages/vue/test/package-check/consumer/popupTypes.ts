// The entry of a popup exports each type that the props of its parts name.
import type { FocusTarget as AlertDialogFocusTarget } from '@vase-ui/vue/alert-dialog';
import type { FocusTarget as DialogFocusTarget } from '@vase-ui/vue/dialog';
import type { FocusTarget as DrawerFocusTarget } from '@vase-ui/vue/drawer';
import type { Anchor, FocusTarget as PopoverFocusTarget } from '@vase-ui/vue/popover';
import type { Anchor as PreviewCardAnchor } from '@vase-ui/vue/preview-card';
import type { FocusTarget as SelectFocusTarget } from '@vase-ui/vue/select';
import type { Anchor as TooltipAnchor } from '@vase-ui/vue/tooltip';

export type PopupTypes = [
  AlertDialogFocusTarget,
  DialogFocusTarget,
  DrawerFocusTarget,
  Anchor,
  PopoverFocusTarget,
  PreviewCardAnchor,
  SelectFocusTarget,
  TooltipAnchor,
];
