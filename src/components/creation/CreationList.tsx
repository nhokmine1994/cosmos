import { BUTTON, ICON_BUTTON } from './fields'
import { t } from '@/i18n'

export interface StudioRow {
  id: string
  name: string
  detail: string
  color: string
}

/** Một hệ: Mặt Trời (không có dòng sao) hoặc sao tự tạo + hành tinh của nó. */
export interface StudioGroup {
  hostId: string
  title: string
  star: StudioRow | null
  planets: readonly StudioRow[]
  canAddPlanet: boolean
}

interface CreationListProps {
  groups: readonly StudioGroup[]
  selectedId: string | null
  onCreatePlanet: (hostId?: string) => void
  onCreateStar: () => void
  onCreateSystem: () => void
  onFocus: (id: string) => void
  onEdit: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onClearAll: () => void
}

/** Danh sách đối tượng tự tạo theo hệ + nút tạo mới. Chỉ hiển thị. */
export function CreationList(p: CreationListProps) {
  const empty = p.groups.every((g) => !g.star && g.planets.length === 0)
  const row = (r: StudioRow, indent: boolean) => (
    <li
      key={r.id}
      className={`group flex items-center gap-2 rounded-lg px-1.5 py-1 ${
        r.id === p.selectedId ? 'bg-white/10' : 'hover:bg-white/5'
      } ${indent ? 'ml-3' : ''}`}
    >
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ background: r.color }}
      />
      <button
        type="button"
        onClick={() => p.onFocus(r.id)}
        title="Focus"
        className="min-w-0 flex-1 rounded text-left focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
      >
        <span className="block truncate text-xs text-white/90">{r.name}</span>
        <span className="block truncate text-[11px] text-white/45">{r.detail}</span>
      </button>
      <button
        type="button"
        className={ICON_BUTTON}
        onClick={() => p.onEdit(r.id)}
        aria-label={`${t('Sửa', 'Edit')} ${r.name}`}
      >
        {t('Sửa', 'Edit')}
      </button>
      <button
        type="button"
        className={ICON_BUTTON}
        onClick={() => p.onDuplicate(r.id)}
        aria-label={`${t('Nhân bản', 'Duplicate')} ${r.name}`}
        title={t('Nhân bản', 'Duplicate')}
      >
        ⧉
      </button>
      <button
        type="button"
        className={`${ICON_BUTTON} hover:text-rose-200`}
        onClick={() => p.onDelete(r.id)}
        aria-label={`${t('Xoá', 'Delete')} ${r.name}`}
        title={t('Xoá', 'Delete')}
      >
        ✕
      </button>
    </li>
  )

  return (
    <>
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        <button type="button" className={BUTTON} onClick={() => p.onCreatePlanet()}>
          {t('+ Hành tinh', '+ Planet')}
        </button>
        <button type="button" className={BUTTON} onClick={p.onCreateStar}>
          {t('+ Ngôi sao', '+ Star')}
        </button>
        <button type="button" className={BUTTON} onClick={p.onCreateSystem}>
          {t('+ Hệ sao', '+ System')}
        </button>
      </div>
      {empty && (
        <p className="mb-3 text-xs text-white/45">
          {t(
            'Chưa có gì. Tạo hành tinh quanh Mặt Trời, hoặc một ngôi sao / hệ sao mới tại nơi bạn đang nhìn.',
            'Nothing yet. Create a planet around the Sun, or a new star / star system where you are looking.',
          )}
        </p>
      )}
      {p.groups.map((g) =>
        !g.star && g.planets.length === 0 ? null : (
          <section key={g.hostId} className="mb-3">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold tracking-[0.15em] text-white/45 uppercase">
                {g.title}
              </h3>
              {g.canAddPlanet && (
                <button
                  type="button"
                  className={ICON_BUTTON}
                  onClick={() => p.onCreatePlanet(g.hostId)}
                >
                  {t('+ hành tinh', '+ planet')}
                </button>
              )}
            </div>
            <ul>
              {g.star && row(g.star, false)}
              {g.planets.map((r) => row(r, !!g.star))}
            </ul>
          </section>
        ),
      )}
      {!empty && (
        <button
          type="button"
          onClick={p.onClearAll}
          className={`${BUTTON} w-full hover:border-rose-300/40 hover:text-rose-100`}
        >
          {t('Xoá tất cả…', 'Delete all…')}
        </button>
      )}
    </>
  )
}
