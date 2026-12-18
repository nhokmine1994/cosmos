import { getCameraRig } from '@/engine/camera'
import { focusFlightSeconds, focusPose, selectObject } from '@/features/objects'
import { useAppStore } from '@/stores/useAppStore'
import { useCreationStore, type CreationDraft, type StarPlacement } from '@/stores/useCreationStore'
import { useSelectionStore } from '@/stores/useSelectionStore'
import { useUiStore } from '@/stores/useUiStore'
import type { CreatedObject, CreatedStar, Vec3 } from '@/types/creation'
import {
  cascadeIds,
  defaultPlanet,
  defaultStar,
  hostIsFull,
  isPlanet,
  isStar,
  planetsOf,
  starById,
  starPlacementError,
} from './model/factory'
import { createdEntity } from './info'
import { LIMITS, MAX_STARS } from './model/limits'
import { t } from '@/i18n'

/** 1 đơn vị cảnh = 100 năm ánh sáng. */
const LY_PER_UNIT = 100
/** Khoảng cách đặt sao mặc định khi camera đang nhìn quá gần (ly). */
const DEFAULT_PLACE_LY = 30
/** Số hành tinh mặc định khi tạo "Hệ sao". */
export const DEFAULT_SYSTEM_PLANETS = 5

const notify = (message: string) => useUiStore.getState().notify(message, 'creation')

/**
 * Tia từ camera theo hướng nhìn. Khoảng cách mặc định: tới điểm nhìn (tâm Orbit) nếu đặt được ở đó,
 * không thì tới chỗ tia cắt mặt phẳng đĩa thiên hà, cuối cùng 30 ly trước mặt.
 */
export function cameraPlacement(): StarPlacement | null {
  const pose = getCameraRig()?.getPose()
  if (!pose) return null
  const origin: Vec3 = [...pose.position]
  const d = [pose.target[0] - origin[0], pose.target[1] - origin[1], pose.target[2] - origin[2]]
  const len = Math.hypot(d[0], d[1], d[2]) || 1
  const dir: Vec3 = [d[0] / len, d[1] / len, d[2] / len]
  const objects = useCreationStore.getState().objects
  const fits = (ly: number) =>
    ly >= LIMITS.placeLy[0] &&
    ly <= LIMITS.placeLy[1] &&
    !starPlacementError(placementPosition({ origin, dir, distanceLy: ly }), objects)
  const candidates = [len * LY_PER_UNIT]
  if (Math.abs(dir[1]) > 1e-6) candidates.push((-origin[1] / dir[1]) * LY_PER_UNIT)
  const distanceLy = candidates.find(fits) ?? DEFAULT_PLACE_LY
  return { origin, dir, distanceLy }
}

export function placementPosition(p: StarPlacement): Vec3 {
  const u = p.distanceLy / LY_PER_UNIT
  return [p.origin[0] + p.dir[0] * u, p.origin[1] + p.dir[1] * u, p.origin[2] + p.dir[2] * u]
}

const hostName = (hostId: string, objects: readonly CreatedObject[]) =>
  hostId === 'sun' ? t('Mặt Trời', 'Sun') : (starById(objects, hostId)?.name ?? '')

/** Sao chủ mặc định cho hành tinh mới: sao tự tạo đang chọn / hệ đang ở / Mặt Trời. */
function defaultHost(objects: readonly CreatedObject[]): string {
  const selected = useSelectionStore.getState().selectedId
  const sel = selected ? objects.find((o) => o.id === selected) : undefined
  if (sel) return isStar(sel) ? sel.id : sel.hostId
  const app = useAppStore.getState()
  if (app.viewMode === 'solar-system' && starById(objects, app.systemHost)) return app.systemHost
  return 'sun'
}

function open(draft: Omit<CreationDraft, 'initial'>) {
  const d: CreationDraft = {
    ...draft,
    initial: { object: draft.object, planetCount: draft.planetCount, placement: draft.placement },
  }
  useCreationStore.getState().setDraft(d)
  const ui = useUiStore.getState()
  if (ui.openPanel !== 'create') ui.togglePanel('create')
}

/** Camera tới hệ của sao chủ (nhìn toàn hệ tới quỹ đạo `aAu`) nếu chưa ở đó — để thấy bản xem trước. */
export function viewHost(hostId: string, aAu: number) {
  const rig = getCameraRig()
  const app = useAppStore.getState()
  if (!rig) return
  if (rig.scale() === 'system' && app.systemHost === hostId) return
  rig.focusSystemBody(hostId, Math.max(aAu * 2.6, 0.5))
}

export function openCreatePlanet(hostId?: string) {
  const { objects } = useCreationStore.getState()
  const host = hostId ?? defaultHost(objects)
  if (hostIsFull(objects, host)) {
    notify(
      t(
        `${hostName(host, objects)} đã đủ hành tinh tự tạo.`,
        `${hostName(host, objects)} already has the maximum number of custom planets.`,
      ),
    )
    return
  }
  const star = host === 'sun' ? null : starById(objects, host)
  const planet = defaultPlanet(host, hostName(host, objects), star, planetsOf(objects, host))
  open({ mode: 'create', object: planet, planetCount: 0, placement: null })
  viewHost(host, planet.orbit.aAu)
}

/** Tạo ngôi sao (`withPlanets` = "Hệ sao": sinh kèm hành tinh). */
export function openCreateStar(withPlanets: boolean) {
  const { objects } = useCreationStore.getState()
  if (objects.filter(isStar).length >= MAX_STARS) {
    notify(
      t(
        `Đã đạt tối đa ${MAX_STARS} ngôi sao tự tạo.`,
        `Reached the maximum of ${MAX_STARS} custom stars.`,
      ),
    )
    return
  }
  const placement = cameraPlacement()
  if (!placement) return
  const star = defaultStar(
    placementPosition(placement),
    objects.filter(isStar).map((s) => s.name),
  )
  open({
    mode: 'create',
    object: star,
    planetCount: withPlanets ? DEFAULT_SYSTEM_PLANETS : 0,
    placement,
  })
}

export function openEdit(id: string) {
  const { objects } = useCreationStore.getState()
  const o = objects.find((x) => x.id === id)
  if (!o) return
  open({
    mode: 'edit',
    object: o,
    planetCount: isStar(o) ? planetsOf(objects, o.id).length : 0,
    placement: null,
  })
  if (isPlanet(o)) viewHost(o.hostId, o.orbit.aAu)
}

/** Cập nhật đối tượng nháp (giữ đúng kiểu sao / hành tinh). */
export function patchDraftObject(patch: Partial<CreatedObject>) {
  const d = useCreationStore.getState().draft
  if (!d) return
  useCreationStore.getState().updateDraft({ object: { ...d.object, ...patch } as CreatedObject })
}

/** Đổi vị trí đặt sao (tia từ camera + khoảng cách). */
export function setDraftPlacement(placement: StarPlacement) {
  const d = useCreationStore.getState().draft
  if (!d || !isStar(d.object)) return
  useCreationStore.getState().updateDraft({
    placement,
    object: { ...d.object, position: placementPosition(placement) } satisfies CreatedStar,
  })
}

/** Ghi nháp; chọn đối tượng vừa tạo / sửa. */
export function commitDraft() {
  const s = useCreationStore.getState()
  const d = s.draft
  if (!d) return
  const id = s.commitDraft()
  if (!id) return
  selectObject(id)
  notify(`${d.mode === 'create' ? t('Đã tạo', 'Created') : t('Đã lưu', 'Saved')} ${d.object.name}`)
}

export function cancelDraft() {
  useCreationStore.getState().setDraft(null)
}

export function duplicateCreated(id: string) {
  const copy = useCreationStore.getState().duplicate(id)
  if (!copy) {
    notify(
      t(
        'Không nhân bản được: hết chỗ quanh sao chủ hoặc cạnh ngôi sao này.',
        'Could not duplicate: no room left around the host star or next to this star.',
      ),
    )
    return
  }
  selectObject(copy.id)
  notify(`${t('Đã tạo', 'Created')} ${copy.name}`)
}

/** Hỏi xác nhận rồi xoá (sao kèm hành tinh). Có thể hoàn tác. */
export function requestDelete(id: string) {
  const { objects } = useCreationStore.getState()
  const o = objects.find((x) => x.id === id)
  if (!o) return
  const planets = cascadeIds(objects, id).length - 1
  useSelectionStore.getState().closeContextMenu()
  useUiStore.getState().askConfirm({
    title: `${t('Xoá', 'Delete')} ${o.name}?`,
    message:
      (planets > 0
        ? t(
            `Cả ${planets} hành tinh quay quanh ${o.name} cũng bị xoá. `,
            `All ${planets} planets orbiting ${o.name} will be deleted too. `,
          )
        : '') + t('Có thể hoàn tác bằng Ctrl+Z.', 'You can undo with Ctrl+Z.'),
    confirmLabel: t('Xoá', 'Delete'),
    onConfirm: () => {
      const removed = useCreationStore.getState().remove(id)
      const sel = useSelectionStore.getState()
      const gone = (x: string) => removed.some((r) => x === r || x.startsWith(`${r}-m`))
      if (sel.selectedId && gone(sel.selectedId)) selectObject(null)
      notify(`${t('Đã xoá', 'Deleted')} ${o.name}`)
    },
  })
}

export function requestClearAll() {
  const n = useCreationStore.getState().objects.length
  if (n === 0) return
  useUiStore.getState().askConfirm({
    title: t('Xoá tất cả đối tượng tự tạo?', 'Delete all custom objects?'),
    message: t(
      `${n} ngôi sao và hành tinh sẽ bị xoá. Có thể hoàn tác bằng Ctrl+Z.`,
      `${n} stars and planets will be deleted. You can undo with Ctrl+Z.`,
    ),
    confirmLabel: t('Xoá tất cả', 'Delete all'),
    onConfirm: () => {
      useCreationStore.getState().clearAll()
      notify(t('Đã xoá tất cả đối tượng tự tạo', 'Deleted all custom objects'))
    },
  })
}

export function undoCreation() {
  const s = useCreationStore.getState()
  if (s.draft) return
  const label = s.undo()
  notify(
    label
      ? `${t('Đã hoàn tác', 'Undone')}: ${label}`
      : t('Không còn gì để hoàn tác', 'Nothing to undo'),
  )
}

export function redoCreation() {
  const s = useCreationStore.getState()
  if (s.draft) return
  const label = s.redo()
  notify(
    label
      ? `${t('Đã làm lại', 'Redone')}: ${label}`
      : t('Không còn gì để làm lại', 'Nothing to redo'),
  )
}

/** Đối tượng tự tạo (sao / hành tinh đã lưu) theo id. */
export function createdById(id: string): CreatedObject | undefined {
  return useCreationStore.getState().objects.find((o) => o.id === id)
}

/** Khoảng cách nhìn toàn hệ sao tự tạo (AU): thấy trọn quỹ đạo ngoài cùng. */
export function systemOverviewAu(starId: string): number {
  const planets = planetsOf(useCreationStore.getState().objects, starId)
  const outer = planets.reduce((m, p) => Math.max(m, p.orbit.aAu * (1 + p.orbit.e)), 0)
  return Math.max(outer * 1.8, 3)
}

/** Bay vào hệ của sao tự tạo, dừng ở góc nhìn toàn hệ. */
export function enterCreatedSystem(starId: string) {
  selectObject(starId)
  getCameraRig()?.focusSystemBody(starId, systemOverviewAu(starId))
}

/** Đang ở trong hệ của sao `starId`? */
export function insideSystemOf(starId: string): boolean {
  const app = useAppStore.getState()
  return app.viewMode === 'solar-system' && app.systemHost === starId
}

/**
 * Focus đối tượng tự tạo. Sao: trong hệ của nó thì quay quanh nó, ngoài hệ thì bay tới như một
 * ngôi sao trong thiên hà. Hành tinh / vệ tinh: bay vào hệ của sao chủ rồi tới thiên thể.
 * Trả false nếu `id` không phải đối tượng tự tạo.
 */
export function focusCreated(id: string): boolean {
  const e = createdEntity(id)
  const rig = getCameraRig()
  if (!e || !rig) return !!e
  selectObject(id)
  if (e.kind !== 'star' || insideSystemOf(id)) {
    rig.focusSystemBody(id)
    return true
  }
  const target = { position: e.object.position, kind: 'star' as const, sizeLy: 0 }
  const from = rig.getPose().position
  const pose = focusPose(target, from)
  const app = useAppStore.getState()
  const start = Math.hypot(...from.map((v, i) => v - e.object.position[i]))
  const seconds = app.settings.reducedMotion
    ? 0
    : focusFlightSeconds(
        start,
        Math.hypot(...pose.position.map((v, i) => v - e.object.position[i])),
      )
  app.setCameraMode('orbit')
  rig.flyTo(pose, seconds)
  return true
}
