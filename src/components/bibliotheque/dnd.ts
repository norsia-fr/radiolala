import type { InjectionKey, Ref } from 'vue'
import type { Id } from '@/domain/common'
import type { DropIndicator, useDragAndDrop } from './useDragAndDrop'

export interface DndContext {
  dragging: Ref<{ id: Id } | null>
  indicator: Ref<DropIndicator | null>
  onPointerDown: ReturnType<typeof useDragAndDrop>['onPointerDown']
  shift: (id: Id, offset: -1 | 1) => void
}

export const DND: InjectionKey<DndContext> = Symbol('dnd')
