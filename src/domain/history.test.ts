import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { newId } from './common'
import {
  HISTORY_MAX,
  HistorySchema,
  addListening,
  recordPlay,
  totalListening,
  type History,
} from './history'
import type { Radio } from './library'

const radio = (n: number, volume?: number): Radio => ({
  kind: 'radio',
  id: newId(),
  name: `Radio ${String(n)}`,
  streamUrl: `https://exemple.fr/${String(n)}.mp3`,
  tags: [],
  languages: [],
  color: '#000000',
  ...(volume === undefined ? {} : { volume }),
})

describe('recordPlay', () => {
  it('ajoute en tête une copie sans identifiant ni volume', () => {
    const history = recordPlay([], radio(1, 0.3), 1000)
    expect(history).toHaveLength(1)
    expect(history[0]?.playedAt).toBe(1000)
    expect(history[0]?.radio).not.toHaveProperty('id')
    expect(history[0]?.radio).not.toHaveProperty('volume')
    expect(v.is(HistorySchema, history)).toBe(true)
  })

  it('ne garde pas de doublon : une radio réécoutée remonte en tête', () => {
    const a = radio(1)
    let history: History = []
    history = recordPlay(history, a, 1)
    history = recordPlay(history, radio(2), 2)
    history = recordPlay(history, { ...a, id: newId() }, 3)
    expect(history.map((e) => e.radio.name)).toEqual(['Radio 1', 'Radio 2'])
    expect(history[0]?.playedAt).toBe(3)
  })

  it('garde le temps d’écoute cumulé quand la radio remonte en tête', () => {
    const a = radio(1)
    let history = recordPlay([], a, 1)
    history = addListening(history, a.streamUrl, 90)
    history = recordPlay(history, radio(2), 2)
    history = addListening(history, a.streamUrl, 30.4)
    history = addListening(history, 'https://ailleurs.fr/x.mp3', 50)
    history = recordPlay(history, a, 3)
    expect(history.map((e) => e.listenedSeconds)).toEqual([120, 0])
    expect(totalListening(history)).toBe(120)
  })

  it('accepte une radio réactive (Proxy de Vue)', () => {
    const history = recordPlay([], reactive<Radio>(radio(1)), 1)
    expect(history[0]?.radio.name).toBe('Radio 1')
  })

  it(`se limite à ${String(HISTORY_MAX)} entrées`, () => {
    let history: History = []
    for (let n = 0; n < HISTORY_MAX + 20; n++) history = recordPlay(history, radio(n), n)
    expect(history).toHaveLength(HISTORY_MAX)
    expect(history[0]?.radio.name).toBe(`Radio ${String(HISTORY_MAX + 19)}`)
  })
})
