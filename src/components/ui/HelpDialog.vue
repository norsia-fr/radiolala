<script setup lang="ts">
import { ref } from 'vue'
import help from '@/assets/aide.md?raw'
import { LINKS } from '@/data/links'
import { parseSections } from '@/domain/markdown'
import AppDialog from './AppDialog.vue'
import AppIcon from './AppIcon.vue'
import DiagnosticReport from './DiagnosticReport.vue'
import MarkdownBlocks from './MarkdownBlocks.vue'

const emit = defineEmits<{ close: [] }>()
const sections = parseSections(help, 2)
/** le diagnostic n'est calculé qu'à l'ouverture de son volet */
const technical = ref(false)
</script>

<template>
  <AppDialog title="Aide" wide @close="emit('close')">
    <details v-for="section in sections" :key="section.title">
      <summary>{{ section.title }}</summary>
      <MarkdownBlocks :blocks="section.blocks" />
    </details>
    <details @toggle="technical = ($event.target as HTMLDetailsElement).open">
      <summary>Infos techniques</summary>
      <p>
        Radiolala est un logiciel libre (licence GPL-3.0), par Norsia. Pour signaler un problème,
        joignez si possible le diagnostic ci-dessous : il ne contient que l'état technique de
        l'application, aucun nom de radio ni de playlist.
      </p>
      <ul class="links">
        <li>
          <a :href="LINKS.issues" target="_blank" rel="noopener noreferrer">
            Signaler un problème <AppIcon name="external" />
          </a>
        </li>
        <li>
          <a :href="LINKS.source" target="_blank" rel="noopener noreferrer">
            Code source <AppIcon name="external" />
          </a>
        </li>
        <li>
          <a :href="LINKS.licence" target="_blank" rel="noopener noreferrer">
            Licence GPL-3.0 <AppIcon name="external" />
          </a>
        </li>
        <li>
          <a :href="LINKS.fontLicences" target="_blank" rel="noopener noreferrer">
            Licences des polices <AppIcon name="external" />
          </a>
        </li>
      </ul>
      <h4>Diagnostic</h4>
      <DiagnosticReport v-if="technical" />
    </details>
  </AppDialog>
</template>

<style scoped>
details {
  border-bottom: 1px solid color-mix(in oklch, currentColor 15%, transparent);
}

details[open] {
  padding-bottom: 0.75rem;
}

summary {
  padding: 0.75rem 0.1rem;
  font-weight: 600;
  cursor: pointer;
}

p {
  margin: 0.4rem 0;
  font-size: 0.92rem;
  line-height: 1.45;
}

h4 {
  margin: 1rem 0 0.4rem;
  font-size: 0.95rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.2rem;
  margin: 0.6rem 0;
  padding: 0;
  list-style: none;
  font-size: 0.92rem;
}

.links a {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: inherit;
}
</style>
