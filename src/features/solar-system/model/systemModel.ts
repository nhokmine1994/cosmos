import { isPlanet, isStar } from '@/features/creation/model/factory'
import {
  EARTH_RADIUS_KM,
  exaggeratedStarRadiusAu,
  generateMoons,
  hostMass,
  KM_PER_AU,
  orbitalPeriodDays,
  starRadiusAu,
} from '@/features/creation/model/physics'
import type { CreatedObject, CreatedPlanet, CreatedStar } from '@/types/creation'
import type { BodyRotation, PlanetEntry } from '@/types/solarSystem'
import { raDecToScene } from '../ephemeris/frames'
import { EXO_SYSTEMS, getExoSystem } from '@/features/exoplanets/model'
import { exoSystemModel } from './exoModel'
import { exaggeratedPlanetRadius } from './sizeScale'
import { BODIES, SOLAR_MODEL, type SystemBody, type SystemModel } from './solarSystem'
import { t } from '@/i18n'

/** Cực hoàng đạo Bắc (xích kinh / xích vĩ): trục quay mặc định của thiên thể tự tạo. */
const ECLIPTIC_POLE = { ra: 270, dec: 66.5607 }
const ECLIPTIC_POLE_SCENE = raDecToScene(ECLIPTIC_POLE.ra, ECLIPTIC_POLE.dec)
const DAYS_PER_CENTURY = 36_525

const rotation = (wPerDay: number): BodyRotation => ({
  poleRA: ECLIPTIC_POLE.ra,
  poleDec: ECLIPTIC_POLE.dec,
  w0: 0,
  wPerDay,
})

/** Sao tự tạo → thiên thể trung tâm của hệ (kind 'sun'). */
export function starBody(star: CreatedStar): SystemBody {
  return {
    id: star.id,
    name: star.name,
    kind: 'sun',
    parentIndex: -1,
    radiusAu: starRadiusAu(star.radiusSolar),
    exaggeratedRadiusAu: exaggeratedStarRadiusAu(star.radiusSolar),
    color: star.color,
    pole: ECLIPTIC_POLE_SCENE,
    rotation: rotation(14),
    created: { source: star, tint: star.color, glow: star.glow, luminosity: star.luminosity },
  }
}

/** Hành tinh tự tạo → PlanetEntry (phần tử Kepler cố định, kinh độ trung bình chạy theo Kepler III). */
export function planetEntry(p: CreatedPlanet, host: CreatedStar | null): PlanetEntry {
  const radiusKm = p.radiusEarth * EARTH_RADIUS_KM
  const periodDays = orbitalPeriodDays(p.orbit.aAu, hostMass(host))
  const { aAu, e, iDeg, phaseDeg, nodeDeg } = p.orbit
  return {
    id: p.id,
    name: p.name,
    aliases: [],
    type: t('Hành tinh tự tạo', 'Custom planet'),
    radiusKm,
    color: p.color,
    texture: `custom-${p.surface}`,
    atmosphere: p.atmosphere,
    rings: p.rings ? { innerKm: radiusKm * 1.35, outerKm: radiusKm * 2.3 } : undefined,
    rotation: rotation((360 * 24) / p.dayHours),
    orbit: {
      j2000: { a: aAu, e, i: iDeg, L: phaseDeg, varpi: nodeDeg, node: nodeDeg },
      perCentury: { a: 0, e: 0, i: 0, L: (360 * DAYS_PER_CENTURY) / periodDays, varpi: 0, node: 0 },
    },
    description: '',
    facts: [],
  }
}

function planetBodies(p: CreatedPlanet, host: CreatedStar | null, parentIndex: number) {
  const planet = planetEntry(p, host)
  const body: SystemBody = {
    id: p.id,
    name: p.name,
    kind: 'planet',
    parentIndex: -1,
    radiusAu: planet.radiusKm / KM_PER_AU,
    exaggeratedRadiusAu: exaggeratedPlanetRadius(planet.radiusKm),
    color: p.color,
    pole: ECLIPTIC_POLE_SCENE,
    rotation: planet.rotation,
    planet,
    created: { source: p, tint: p.color, atmosphereColor: p.atmosphereColor },
  }
  const scale = body.exaggeratedRadiusAu / body.radiusAu
  const moons: SystemBody[] = generateMoons(p).map((m) => ({
    id: m.id,
    name: m.name,
    kind: 'moon',
    parentIndex,
    radiusAu: m.radiusKm / KM_PER_AU,
    exaggeratedRadiusAu: (m.radiusKm / KM_PER_AU) * scale,
    color: m.color,
    pole: body.pole,
    rotation: body.rotation,
    moon: {
      id: m.id,
      name: m.name,
      aliases: [],
      parent: p.id,
      radiusKm: m.radiusKm,
      color: m.color,
      orbit: {
        frame: 'parentEquator',
        aKm: m.aKm,
        e: 0,
        i: m.i,
        L0: m.L0,
        ratePerDay: m.ratePerDay,
        node: 0,
        nodeRatePerDay: 0,
        varpi: 0,
        varpiRatePerDay: 0,
        phaseClass: 'simulated',
      },
      description: '',
    },
    created: { source: p, tint: m.color },
  }))
  return { body, moons }
}

/**
 * Mô hình hệ của sao chủ `hostId` ('sun', sao có hành tinh thật hoặc sao tự tạo) gồm cả đối tượng tự tạo quanh nó.
 * Không có gì tự tạo quanh Mặt Trời → `SOLAR_MODEL` (cùng tham chiếu). Sao chủ không còn → null.
 */
export function buildSystemModel(
  hostId: string,
  creations: readonly CreatedObject[],
): SystemModel | null {
  const exo = getExoSystem(hostId)
  if (exo) return exoSystemModel(exo)
  const host = hostId === 'sun' ? null : creations.find((o) => o.id === hostId)
  if (host === undefined || (host && !isStar(host))) return null
  const planets = creations.filter((o): o is CreatedPlanet => isPlanet(o) && o.hostId === hostId)
  if (!host && planets.length === 0) return SOLAR_MODEL

  const bodies: SystemBody[] = host ? [starBody(host)] : [...BODIES]
  const moons: SystemBody[] = []
  for (const p of planets) {
    const { body, moons: m } = planetBodies(p, host, bodies.length)
    bodies.push(body)
    moons.push(...m)
  }
  bodies.push(...moons)
  return { hostId, bodies, index: new Map(bodies.map((b, i) => [b.id, i])) }
}

/** Mọi thiên thể tự tạo có thể hiện trong cảnh hệ (nhãn DOM): sao, hành tinh, vệ tinh. */
export function createdSystemBodies(creations: readonly CreatedObject[]): SystemBody[] {
  const out: SystemBody[] = []
  const hosts = new Map<string, CreatedStar>()
  for (const o of creations) {
    if (isStar(o)) {
      hosts.set(o.id, o)
      out.push(starBody(o))
    }
  }
  for (const o of creations) {
    if (!isPlanet(o)) continue
    const { body, moons } = planetBodies(o, hosts.get(o.hostId) ?? null, 0)
    out.push(body, ...moons)
  }
  return out
}

/** Mọi sao và hành tinh của các hệ có thật (nhãn DOM trong cảnh hệ). */
export function exoSystemBodies(): SystemBody[] {
  return EXO_SYSTEMS.flatMap((s) => exoSystemModel(s).bodies)
}
