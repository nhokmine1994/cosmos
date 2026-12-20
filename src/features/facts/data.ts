import data from '@/data/facts.json'
import type { BodyPlace, Place } from './place'
import { pick } from '@/i18n'

interface Bilingual {
  vi: string
  en: string
}

/** Một chủ đề như ghi trong src/data/facts.json. */
export interface FactTopic {
  id: string
  q: Bilingual
  a: Bilingual
  sources: string[]
}

export interface FactSource {
  name: string
  url: string
}

export type FactSet = Exclude<Place['kind'], 'body'> | BodyPlace

const SOURCES: Record<string, FactSource> = data.sources
const PLACES: Record<FactSet, FactTopic[]> = data.places
const SYSTEMS: Record<string, FactTopic> = data.systems

const factSet = (place: Place): FactSet => (place.kind === 'body' ? place.body : place.kind)

/** Các chủ đề của nơi đang xem, theo thứ tự hiện trong danh sách. */
export function topicsFor(place: Place): FactTopic[] {
  const topics = PLACES[factSet(place)]
  // Câu hay hỏi nhất về Mặt Trời cũng có ngay khi nhìn cả hệ.
  if (place.kind === 'solar-system') return [...topics, PLACES.sun[0]]
  const own = place.kind === 'exoplanets' ? SYSTEMS[place.system] : undefined
  return own ? [own, ...topics] : topics
}

export const question = (t: FactTopic) => pick(t.q.vi, t.q.en)
export const answer = (t: FactTopic) => pick(t.a.vi, t.a.en)
export const sourcesOf = (t: FactTopic): FactSource[] => t.sources.map((id) => SOURCES[id])
