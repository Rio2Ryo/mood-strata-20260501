import { describe, expect, it } from 'vitest'
import {
  addLayer,
  clampIntensity,
  createLayer,
  deleteLayer,
  parseLayers,
  serializeLayers,
  summarizeLayers,
  updateLayer,
  type MoodLayer,
} from './mood'

const baseLayer: MoodLayer = {
  id: 'a',
  mood: 'focus',
  memo: '集中できた',
  intensity: 3,
  createdAt: '2026-05-01T00:00:00.000Z',
}

describe('mood logic', () => {
  it('強度を1〜5に丸める', () => {
    expect(clampIntensity(-10)).toBe(1)
    expect(clampIntensity(3.6)).toBe(4)
    expect(clampIntensity(99)).toBe(5)
  })

  it('層作成時にメモと強度を正規化する', () => {
    const layer = createLayer({
      id: 'b',
      mood: 'discovery',
      memo: `  ${'発'.repeat(100)}  `,
      intensity: 9,
      createdAt: baseLayer.createdAt,
    })

    expect(layer.memo).toHaveLength(80)
    expect(layer.intensity).toBe(5)
  })

  it('新しい層を先頭に追加する', () => {
    const next = { ...baseLayer, id: 'b', mood: 'recovery' as const }
    expect(addLayer([baseLayer], next).map((layer) => layer.id)).toEqual(['b', 'a'])
  })

  it('層を更新・削除できる', () => {
    const updated = updateLayer([baseLayer], 'a', { memo: '更新', intensity: 0 })
    expect(updated[0]).toMatchObject({ memo: '更新', intensity: 1 })
    expect(deleteLayer(updated, 'a')).toEqual([])
  })

  it('サマリーを算出する', () => {
    const summary = summarizeLayers([
      baseLayer,
      { ...baseLayer, id: 'b', mood: 'discovery', intensity: 5 },
      { ...baseLayer, id: 'c', mood: 'discovery', intensity: 4 },
    ])

    expect(summary.count).toBe(3)
    expect(summary.dominantMood).toBe('discovery')
    expect(summary.totalIntensity).toBe(12)
    expect(summary.averageIntensity).toBe(4)
  })

  it('壊れた保存データは空配列へフォールバックし、範囲外の値は正規化する', () => {
    expect(parseLayers('not-json')).toEqual([])
    expect(parseLayers(JSON.stringify([{ bad: true }]))).toEqual([])
    expect(parseLayers(serializeLayers([baseLayer]))).toEqual([baseLayer])
    expect(parseLayers(JSON.stringify([{ ...baseLayer, intensity: 99, memo: ` ${'長'.repeat(90)} ` }]))[0]).toMatchObject({
      intensity: 5,
      memo: '長'.repeat(80),
    })
  })
})
