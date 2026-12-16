import { useMemo } from 'react'
import { CreationList, type StudioGroup, type StudioRow } from '@/components/creation/CreationList'
import { ICON_BUTTON } from '@/components/creation/fields'
import { PlanetEditor, StarEditor } from '@/components/creation/ObjectEditor'
import { Panel } from '@/components/panels/Panel'
import {
  cameraPlacement,
  cancelDraft,
  commitDraft,
  duplicateCreated,
  openCreatePlanet,
  openCreateStar,
  openEdit,
  patchDraftObject,
  redoCreation,
  requestClearAll,
  requestDelete,
  setDraftPlacement,
  undoCreation,
  viewHost,
} from '@/features/creation/actions'
import {
  hostIsFull,
  isPlanet,
  isStar,
  planetOrbitError,
  planetsOf,
  starById,
  starPlacementError,
} from '@/features/creation/model/factory'
import {
  MAX_PLANETS_PER_HOST,
  SURFACE_COLOR,
  SURFACE_LABEL,
} from '@/features/creation/model/limits'
import { hostMass, orbitalPeriodDays } from '@/features/creation/model/physics'
import { formatAu, formatDays } from '@/features/solar-system'
import { useCreationStore, type CreationDraft } from '@/stores/useCreationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CreatedObject, CreatedPlanet, CreatedStar } from '@/types/creation'
import { focusAny } from './navigation'

const fmt = (v: number, digits = 2) =>
  v.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })

function planetRow(p: CreatedPlanet): StudioRow {
  return {
    id: p.id,
    name: p.name,
    detail: `${SURFACE_LABEL[p.surface]} · ${fmt(p.radiusEarth)} R⊕ · ${formatAu(p.orbit.aAu)}`,
    color: p.color,
  }
}

function groupsOf(objects: readonly CreatedObject[]): StudioGroup[] {
  const sun: StudioGroup = {
    hostId: 'sun',
    title: 'Quanh Mặt Trời',
    star: null,
    planets: planetsOf(objects, 'sun').map(planetRow),
    canAddPlanet: !hostIsFull(objects, 'sun'),
  }
  const stars = objects.filter(isStar).map((s): StudioGroup => ({
    hostId: s.id,
    title: `Hệ ${s.name}`,
    star: {
      id: s.id,
      name: s.name,
      detail: `Ngôi sao · ${fmt(s.radiusSolar)} R☉ · ${fmt(s.luminosity, 3)} L☉`,
      color: s.color,
    },
    planets: planetsOf(objects, s.id).map(planetRow),
    canAddPlanet: !hostIsFull(objects, s.id),
  }))
  return [sun, ...stars]
}

/** Creation Studio: danh sách đối tượng tự tạo, hoặc form tạo / sửa khi đang có nháp. */
export function AppCreationStudio() {
  const objects = useCreationStore((s) => s.objects)
  const draft = useCreationStore((s) => s.draft)
  const canUndo = useCreationStore((s) => s.past.length > 0)
  const canRedo = useCreationStore((s) => s.future.length > 0)
  const selectedId = useSelectionStore((s) => s.selectedId)
  const closePanel = useUiStore((s) => s.closePanel)
  const groups = useMemo(() => groupsOf(objects), [objects])

  const actions = (
    <>
      <button
        type="button"
        className={ICON_BUTTON}
        onClick={undoCreation}
        disabled={!canUndo || !!draft}
        title="Hoàn tác (Ctrl+Z)"
        aria-label="Hoàn tác"
      >
        ↶
      </button>
      <button
        type="button"
        className={ICON_BUTTON}
        onClick={redoCreation}
        disabled={!canRedo || !!draft}
        title="Làm lại (Ctrl+Shift+Z)"
        aria-label="Làm lại"
      >
        ↷
      </button>
    </>
  )

  const close = () => {
    cancelDraft()
    closePanel()
  }

  return (
    <Panel title={title(draft)} onClose={close} actions={actions} wide>
      {draft ? (
        <DraftEditor draft={draft} objects={objects} />
      ) : (
        <CreationList
          groups={groups}
          selectedId={selectedId}
          onCreatePlanet={(host) => openCreatePlanet(host)}
          onCreateStar={() => openCreateStar(false)}
          onCreateSystem={() => openCreateStar(true)}
          onFocus={focusAny}
          onEdit={openEdit}
          onDuplicate={duplicateCreated}
          onDelete={requestDelete}
          onClearAll={requestClearAll}
        />
      )}
    </Panel>
  )
}

function title(draft: CreationDraft | null): string {
  if (!draft) return 'Creation Studio'
  const what = isStar(draft.object)
    ? draft.mode === 'create' && draft.planetCount > 0
      ? 'hệ sao'
      : 'ngôi sao'
    : 'hành tinh'
  return `${draft.mode === 'create' ? 'Tạo' : 'Sửa'} ${what}`
}

function DraftEditor({
  draft,
  objects,
}: {
  draft: CreationDraft
  objects: readonly CreatedObject[]
}) {
  const reset = () => useCreationStore.getState().resetDraft()
  const frame = {
    mode: draft.mode,
    onConfirm: commitDraft,
    onCancel: cancelDraft,
    onReset: reset,
  }
  const o = draft.object

  if (isPlanet(o)) {
    const host = o.hostId === 'sun' ? null : starById(objects, o.hostId)
    const original = objects.find((x) => x.id === o.id)
    const movedHost = !original || (isPlanet(original) && original.hostId !== o.hostId)
    const error =
      (movedHost && hostIsFull(objects, o.hostId)
        ? `Sao chủ đã đủ ${MAX_PLANETS_PER_HOST} hành tinh tự tạo.`
        : null) ?? planetOrbitError(o, host)
    const hosts = [
      { id: 'sun', label: 'Mặt Trời' },
      ...objects.filter(isStar).map((s) => ({ id: s.id, label: s.name })),
    ]
    return (
      <PlanetEditor
        {...frame}
        planet={o}
        hosts={hosts}
        error={error}
        periodLabel={formatDays(orbitalPeriodDays(o.orbit.aAu, hostMass(host)))}
        onChange={(patch) => {
          // Đổi bề mặt mà màu vẫn là màu gợi ý cũ → dùng màu gợi ý của bề mặt mới.
          if (patch.surface && o.color === SURFACE_COLOR[o.surface]) {
            patch = { ...patch, color: SURFACE_COLOR[patch.surface] }
          }
          patchDraftObject(patch)
        }}
        onHostChange={(hostId) => {
          patchDraftObject({ hostId } satisfies Partial<CreatedPlanet>)
          viewHost(hostId, o.orbit.aAu)
        }}
      />
    )
  }

  const star = o as CreatedStar
  const planetCount = planetsOf(objects, star.id).length
  return (
    <StarEditor
      {...frame}
      star={star}
      error={starPlacementError(star.position, objects, star.id)}
      distanceLy={draft.placement?.distanceLy ?? null}
      planetCount={draft.mode === 'create' ? draft.planetCount : null}
      planetsLabel={
        planetCount === 0
          ? 'Chưa có hành tinh. Thêm từ danh sách Studio (+ hành tinh).'
          : `${planetCount} hành tinh — sửa từng hành tinh trong danh sách Studio.`
      }
      onChange={(patch) => patchDraftObject(patch)}
      onDistanceChange={(distanceLy) =>
        draft.placement && setDraftPlacement({ ...draft.placement, distanceLy })
      }
      onAimAtView={() => {
        const p = cameraPlacement()
        if (p)
          setDraftPlacement(draft.placement ? { ...p, distanceLy: draft.placement.distanceLy } : p)
      }}
      onPlanetCountChange={(n) => useCreationStore.getState().updateDraft({ planetCount: n })}
    />
  )
}
