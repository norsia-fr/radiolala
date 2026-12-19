<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { COUNTRY_CODES } from '@/data/codes'
import { RADIO_BROWSER_LANGUAGES } from '@/data/radioBrowserLanguages'
import { radiosOf, type Playlist } from '@/domain/library'
import { addRadio, nextItemColors } from '@/domain/libraryOps'
import { RESULT_LIMITS, type Station } from '@/services/radioBrowser'
import { useAppearanceStore } from '@/stores/appearance'
import { usePlayerStore } from '@/stores/player'
import { useSearchStore } from '@/stores/search'
import { collator, countryName, languageName } from '@/utils/names'
import { safeUrl } from '@/utils/safeUrl'

const search = useSearchStore()
const { criteria, status, results, searched, server } = storeToRefs(search)
/** playlist où ranger les radios ajoutées */
const props = defineProps<{ playlist: Playlist }>()
const { appearance } = storeToRefs(useAppearanceStore())
const colors = () => nextItemColors(props.playlist, appearance.value.radios)
const player = usePlayerStore()
const { nowPlaying, isActive } = storeToRefs(player)

const byName = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name)
const countries = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort(byName)
const languages = Object.keys(RADIO_BROWSER_LANGUAGES)
  .map((code) => ({ code, name: languageName(code) }))
  .sort(byName)
const GENRES = [
  'ambient',
  'blues',
  'chillout',
  'classical',
  'country',
  'dance',
  'electronic',
  'folk',
  'funk',
  'hip hop',
  'house',
  'jazz',
  'latin',
  'lounge',
  'metal',
  'news',
  'oldies',
  'pop',
  'punk',
  'reggae',
  'rock',
  'soul',
  'talk',
  'techno',
  'world music',
  '80s',
  '90s',
]

const filtersOpen = ref(false)
const activeFilters = computed(() => {
  const c = criteria.value
  return [c.country, c.language, c.genre.trim(), c.httpsOnly].filter(Boolean).length
})

/** un flux http ne passe pas toujours sur une page https : prévenir seulement dans ce cas */
const securePage = location.protocol === 'https:'

function meta(station: Station): string {
  const { country, codec, bitrate } = station.data
  const format = [codec, bitrate ? `${String(bitrate)} kbit/s` : ''].filter(Boolean).join(' ')
  return [country ? countryName(country) : '', format].filter(Boolean).join(' · ')
}

function checkedOn(station: Station): string {
  return station.lastCheckOk ? new Date(station.lastCheckOk).toLocaleDateString('fr-FR') : ''
}

const listening = (station: Station) =>
  isActive.value && nowPlaying.value?.streamUrl === station.data.streamUrl

function toggleListen(station: Station) {
  if (listening(station)) {
    player.stop()
    return
  }
  player.playExternal({ ...station.data, ...colors() })
  search.countClick(station)
}

const added = (station: Station) =>
  Array.from(radiosOf(props.playlist)).some(
    ({ radio }) => radio.streamUrl === station.data.streamUrl,
  )

async function add(station: Station) {
  addRadio(props.playlist, { ...station.data, ...colors() })
  await nextTick()
  document.getElementById(`added-${station.id}`)?.focus()
}
</script>

<template>
  <section class="search" aria-labelledby="search-title">
    <h3 id="search-title" class="visually-hidden">Rechercher une radio</h3>
    <form role="search" aria-labelledby="search-title" @submit.prevent="search.run()">
      <div class="bar">
        <input
          v-model="criteria.name"
          type="search"
          aria-label="Nom de la radio"
          placeholder="Nom de la radio"
          enterkeyhint="search"
          maxlength="100"
        />
        <button
          type="button"
          class="icon-button filters-button"
          :class="{ active: filtersOpen }"
          :aria-label="activeFilters ? `Filtres (${String(activeFilters)} actifs)` : 'Filtres'"
          title="Filtres"
          aria-controls="search-filters"
          :aria-expanded="filtersOpen"
          @click="filtersOpen = !filtersOpen"
        >
          <AppIcon name="filter" />
          <span v-if="activeFilters" class="count" aria-hidden="true">{{ activeFilters }}</span>
        </button>
        <button type="submit" class="icon-button" aria-label="Rechercher" title="Rechercher">
          <AppIcon name="search" />
        </button>
      </div>

      <div v-show="filtersOpen" id="search-filters" class="filters">
        <label class="field">
          Pays
          <select v-model="criteria.country">
            <option value="">Tous</option>
            <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.name }}</option>
          </select>
        </label>
        <label class="field">
          Langue
          <select v-model="criteria.language">
            <option value="">Toutes</option>
            <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.name }}</option>
          </select>
        </label>
        <label class="field">
          Genre (en anglais)
          <input
            v-model="criteria.genre"
            type="text"
            list="search-genres"
            placeholder="jazz, rock, news…"
            maxlength="50"
          />
        </label>
        <datalist id="search-genres">
          <option v-for="g in GENRES" :key="g" :value="g"></option>
        </datalist>
        <div class="row">
          <label class="switch">
            <input v-model="criteria.httpsOnly" type="checkbox" role="switch" />
            Flux https seulement
          </label>
          <label class="limit">
            <select v-model.number="criteria.limit">
              <option v-for="n in RESULT_LIMITS" :key="n" :value="n">{{ n }}</option>
            </select>
            résultats au plus
          </label>
        </div>
      </div>

      <p class="notice">
        La recherche interroge
        <a href="https://www.radio-browser.info/" target="_blank" rel="noopener noreferrer"
          >Radio-Browser</a
        >, un annuaire libre de radios<template v-if="server"> (serveur {{ server }})</template>.
      </p>
    </form>

    <p class="status" role="status">
      <template v-if="status === 'loading'">Recherche…</template>
      <template v-else-if="status === 'error'">
        Radio-Browser ne répond pas. Vérifiez la connexion ou réessayez plus tard.
      </template>
      <template v-else-if="status === 'done' && results.length === 0">
        Aucune radio trouvée pour : {{ searched }}
      </template>
      <template v-else-if="status === 'done'">
        {{ results.length }} {{ results.length > 1 ? 'radios' : 'radio' }} pour : {{ searched }}
      </template>
    </p>
    <button v-if="status === 'error'" type="button" class="text-button" @click="search.run()">
      Réessayer
    </button>

    <ul v-if="results.length > 0" class="results" :aria-busy="status === 'loading'">
      <li v-for="station in results" :key="station.id" class="result">
        <button
          type="button"
          class="icon-button"
          :class="{ on: listening(station) }"
          :aria-label="`${listening(station) ? 'Arrêter' : 'Écouter'} ${station.data.name}`"
          @click="toggleListen(station)"
        >
          <AppIcon :name="listening(station) ? 'stop' : 'play'" />
        </button>
        <details>
          <summary>
            <span class="name">{{ station.data.name }}</span>
            <span class="meta">
              {{ meta(station) }}
              <span
                v-if="securePage && station.data.streamUrl.startsWith('http:')"
                class="http"
                title="Flux non sécurisé : il peut ne pas fonctionner ici"
              >
                <AppIcon name="warning" /> http
              </span>
            </span>
          </summary>
          <dl>
            <dt>Flux</dt>
            <dd>
              <a
                :href="safeUrl(station.data.streamUrl) ?? undefined"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ station.data.streamUrl }}
              </a>
            </dd>
            <template v-if="station.data.homepage">
              <dt>Site</dt>
              <dd>
                <a
                  :href="safeUrl(station.data.homepage) ?? undefined"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {{ station.data.homepage }}
                </a>
              </dd>
            </template>
            <template v-if="station.data.languages.length > 0">
              <dt>Langue</dt>
              <dd>{{ station.data.languages.map(languageName).join(', ') }}</dd>
            </template>
            <template v-if="station.data.tags.length > 0">
              <dt>Genres</dt>
              <dd>{{ station.data.tags.join(', ') }}</dd>
            </template>
            <template v-if="station.lastCheckOk">
              <dt>Vérifiée le</dt>
              <dd>{{ checkedOn(station) }}</dd>
            </template>
          </dl>
        </details>
        <span
          v-if="added(station)"
          :id="`added-${station.id}`"
          class="added"
          tabindex="-1"
          :aria-label="`${station.data.name} est dans « ${playlist.name} »`"
          :title="`Dans « ${playlist.name} »`"
        >
          <AppIcon name="check" />
        </span>
        <button
          v-else
          type="button"
          class="icon-button"
          :aria-label="`Ajouter ${station.data.name} à « ${playlist.name} »`"
          :title="`Ajouter à « ${playlist.name} »`"
          @click="add(station)"
        >
          <AppIcon name="plus" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.bar input {
  flex: 1;
  min-width: 0;
  padding: 0.45rem 0.6rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font-size: 1rem;
}

.filters-button {
  position: relative;
}

.filters-button.active {
  color: var(--player-title);
}

.count {
  position: absolute;
  top: -0.15rem;
  right: -0.15rem;
  min-width: 1rem;
  padding: 0 0.2rem;
  border-radius: 999px;
  background: var(--player-title);
  color: var(--accent-fg);
  font-size: 0.7rem;
  line-height: 1rem;
  text-align: center;
}

.filters {
  margin-top: 0.75rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  font-size: 0.9rem;
}

.limit {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.limit select {
  padding: 0.2rem 0.3rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font: inherit;
}

.notice {
  margin: 0.5rem 0 0;
  font-size: 0.8rem;
  opacity: 0.7;
}

.notice a {
  color: inherit;
}

.status {
  margin: 0.75rem 0 0.25rem;
  font-size: 0.9rem;
}

.status:empty {
  display: none;
}

.results {
  display: grid;
  gap: 0.25rem;
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
}

.results[aria-busy='true'] {
  opacity: 0.5;
}

.result {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: start;
  gap: 0.25rem;
  padding: 0.25rem 0;
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

.result .on {
  color: var(--player-title);
}

summary {
  display: grid;
  padding: 0.3rem 0;
  cursor: pointer;
  list-style: none;
}

summary::-webkit-details-marker {
  display: none;
}

.name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.meta {
  font-size: 0.8rem;
  opacity: 0.8;
}

.http {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  margin-left: 0.3rem;
  color: var(--warning-fg);
}

dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.2rem 0.6rem;
  margin: 0.25rem 0 0.5rem;
  font-size: 0.8rem;
}

dt {
  opacity: 0.7;
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}

dd a {
  color: inherit;
}

.added {
  display: inline-flex;
  padding: 0.35rem;
  color: var(--player-title);
  font-size: 1.15rem;
}
</style>
