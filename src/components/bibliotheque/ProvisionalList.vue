<script setup lang="ts">
import { storeToRefs } from 'pinia'
import type { Radio } from '@/domain/library'
import { useLibraryStore } from '@/stores/library'
import { usePlayerStore } from '@/stores/player'
import { readableTextColor } from '@/utils/color'

const player = usePlayerStore()
const { currentRadio } = storeToRefs(player)
const { activePlaylist } = storeToRefs(useLibraryStore())

const colors = (radio: Radio) => ({
  backgroundColor: radio.color,
  color: radio.nameColor ?? readableTextColor(radio.color),
})
</script>

<template>
  <section class="list" aria-labelledby="list-title">
    <h2 id="list-title">{{ activePlaylist.name }}</h2>
    <p class="note">Liste provisoire : la vraie bibliothèque arrive à l’étape 5.</p>
    <ul>
      <li v-for="item in activePlaylist.items" :key="item.id">
        <button
          v-if="item.kind === 'radio'"
          type="button"
          class="radio"
          :style="colors(item)"
          :aria-current="item.id === currentRadio?.id"
          @click="player.toggle(item)"
        >
          {{ item.name }}
        </button>
        <details v-else>
          <summary :style="{ backgroundColor: item.color, color: readableTextColor(item.color) }">
            {{ item.name }} <span class="count">({{ item.radios.length }})</span>
          </summary>
          <ul>
            <li v-for="radio in item.radios" :key="radio.id">
              <button
                type="button"
                class="radio"
                :style="colors(radio)"
                :aria-current="radio.id === currentRadio?.id"
                @click="player.toggle(radio)"
              >
                {{ radio.name }}
              </button>
            </li>
          </ul>
        </details>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.list {
  margin: 1rem auto;
  padding: 0 1rem 2rem;
  max-width: var(--content-width);
}

h2 {
  margin: 0;
  font-size: 1.1rem;
}

.note {
  margin: 0.25rem 0 1rem;
  font-size: 0.85rem;
  opacity: 0.6;
}

ul {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

details ul {
  margin: 0.4rem 0 0.4rem 1rem;
}

.radio,
summary {
  display: block;
  width: 100%;
  padding: 0.6rem 0.9rem;
  border: 0;
  border-radius: 0.5rem;
  font-family: var(--list-font);
  font-size: var(--list-font-size);
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}

.radio:hover,
summary:hover {
  filter: invert(1);
}

.radio[aria-current='true'] {
  outline: 3px solid var(--player-title);
  outline-offset: 2px;
}

.count {
  font-weight: 400;
  opacity: 0.8;
}
</style>
