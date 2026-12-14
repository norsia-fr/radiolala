<script setup lang="ts">
import { nextTick, useId, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const props = defineProps<{ side: 'left' | 'right'; title: string; open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const root = useTemplateRef<HTMLElement>('root')
let opener: HTMLElement | null = null

watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
      await nextTick()
      root.value?.focus({ preventScroll: true })
    } else if (root.value?.contains(document.activeElement)) {
      opener?.focus({ preventScroll: true })
    }
  },
)
</script>

<template>
  <aside
    ref="root"
    class="side-panel"
    :class="[side, { open }]"
    :inert="!open"
    :aria-labelledby="titleId"
    tabindex="-1"
  >
    <header>
      <h2 :id="titleId">{{ title }}</h2>
      <button
        type="button"
        class="icon-button"
        :aria-label="`Fermer ${title.toLowerCase()}`"
        title="Fermer"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <slot name="nav" />
    <div class="body">
      <slot />
    </div>
    <footer v-if="$slots.footer">
      <slot name="footer" />
    </footer>
  </aside>
</template>

<style scoped>
.side-panel {
  position: fixed;
  inset-block: 0;
  z-index: 15;
  display: flex;
  flex-direction: column;
  width: min(24rem, 100vw - 2.5rem);
  background: var(--panel-bg);
  color: var(--panel-fg);
  box-shadow: 0 0 1.5rem rgb(0 0 0 / 0.5);
  visibility: hidden;
  transition:
    transform 0.25s ease,
    visibility 0s 0.25s;
}

.side-panel:focus {
  outline: none;
}

.left {
  left: 0;
  transform: translateX(-100%);
}

.right {
  right: 0;
  transform: translateX(100%);
}

.open {
  transform: none;
  visibility: visible;
  transition: transform 0.25s ease;
}

@media (prefers-reduced-motion: reduce) {
  .side-panel,
  .open {
    transition: none;
  }
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.6rem 0.6rem 0.6rem 1rem;
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

h2 {
  margin: 0;
  font-size: 1.2rem;
}

.body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem;
}

footer {
  padding: 0.6rem 1rem;
  border-top: 1px solid color-mix(in oklch, currentColor 15%, transparent);
  font-size: 0.85rem;
}
</style>

<style>
/* grand écran : la page se décale au lieu de passer sous le panneau */
@media (min-width: 75rem) {
  body {
    transition: padding 0.25s ease;
  }

  body:has(.side-panel.left.open) {
    padding-left: 24rem;
  }

  body:has(.side-panel.right.open) {
    padding-right: 24rem;
  }
}

@media (min-width: 75rem) and (prefers-reduced-motion: reduce) {
  body {
    transition: none;
  }
}
</style>
