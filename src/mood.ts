export const moodTypes = ['focus', 'stuck', 'discovery', 'tired', 'recovery', 'chaos'] as const

export type MoodType = (typeof moodTypes)[number]

export type MoodLayer = {
  id: string
  mood: MoodType
  memo: string
  intensity: number
  createdAt: string
}

export type MoodMeta = {
  label: string
  color: string
  accent: string
  textColor: string
}

export const moodMeta: Record<MoodType, MoodMeta> = {
  focus: { label: '集中', color: '#1d4ed8', accent: '#dbeafe', textColor: '#ffffff' },
  stuck: { label: '停滞', color: '#6d28d9', accent: '#ede9fe', textColor: '#ffffff' },
  discovery: { label: '発見', color: '#fbbf24', accent: '#fef3c7', textColor: '#182033' },
  tired: { label: '疲労', color: '#475569', accent: '#e2e8f0', textColor: '#ffffff' },
  recovery: { label: '回復', color: '#34d399', accent: '#d1fae5', textColor: '#082f23' },
  chaos: { label: '混沌', color: '#b91c1c', accent: '#fee2e2', textColor: '#ffffff' },
}

export type MoodSummary = {
  count: number
  dominantMood: MoodType | null
  totalIntensity: number
  averageIntensity: number
  comment: string
}

export function clampIntensity(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(5, Math.max(1, Math.round(value)))
}

export function normalizeMemo(value: string): string {
  return value.trim().slice(0, 80)
}

export function createLayer(params: {
  id: string
  mood: MoodType
  memo: string
  intensity: number
  createdAt: string
}): MoodLayer {
  return {
    id: params.id,
    mood: params.mood,
    memo: normalizeMemo(params.memo),
    intensity: clampIntensity(params.intensity),
    createdAt: params.createdAt,
  }
}

export function addLayer(layers: MoodLayer[], layer: MoodLayer): MoodLayer[] {
  return [layer, ...layers]
}

export function updateLayer(
  layers: MoodLayer[],
  id: string,
  patch: Partial<Pick<MoodLayer, 'memo' | 'intensity' | 'mood'>>,
): MoodLayer[] {
  return layers.map((layer) =>
    layer.id === id
      ? {
          ...layer,
          ...patch,
          memo: patch.memo === undefined ? layer.memo : normalizeMemo(patch.memo),
          intensity:
            patch.intensity === undefined ? layer.intensity : clampIntensity(patch.intensity),
        }
      : layer,
  )
}

export function deleteLayer(layers: MoodLayer[], id: string): MoodLayer[] {
  return layers.filter((layer) => layer.id !== id)
}

export function summarizeLayers(layers: MoodLayer[]): MoodSummary {
  const count = layers.length
  const totalIntensity = layers.reduce((sum, layer) => sum + layer.intensity, 0)

  if (count === 0) {
    return {
      count,
      dominantMood: null,
      totalIntensity,
      averageIntensity: 0,
      comment: 'まだ何も積もっていません。最初の気分を一層だけ置いてみましょう。',
    }
  }

  const counts = new Map<MoodType, number>()
  for (const layer of layers) {
    counts.set(layer.mood, (counts.get(layer.mood) ?? 0) + 1)
  }

  const dominantMood = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
  const averageIntensity = Number((totalIntensity / count).toFixed(1))
  const lastMood = layers[0].mood

  const commentByMood: Record<MoodType, string> = {
    focus: '集中の層が厚めです。流れに乗れている日です。',
    stuck: '停滞も立派な地層です。次の小さな一手を探しましょう。',
    discovery: '発見が目立つ日です。あとで見返す価値がありそうです。',
    tired: '疲労のサインがあります。回復の層を意識して足しましょう。',
    recovery: '回復の層が効いています。無理なく進められています。',
    chaos: '混沌の中に素材があります。切り口を変えると発見に変わりそうです。',
  }

  return {
    count,
    dominantMood,
    totalIntensity,
    averageIntensity,
    comment:
      lastMood === dominantMood
        ? commentByMood[dominantMood]
        : `直近は${moodMeta[lastMood].label}、全体では${moodMeta[dominantMood].label}が多い日です。`,
  }
}

export function serializeLayers(layers: MoodLayer[]): string {
  return JSON.stringify(layers)
}

export function parseLayers(value: string | null): MoodLayer[] {
  if (!value) return []

  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return []

    return parsed.filter(isMoodLayer).map((layer) => ({
      ...layer,
      memo: normalizeMemo(layer.memo),
      intensity: clampIntensity(layer.intensity),
    }))
  } catch {
    return []
  }
}

function isMoodLayer(value: unknown): value is MoodLayer {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<MoodLayer>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.memo === 'string' &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.intensity === 'number' &&
    moodTypes.includes(candidate.mood as MoodType)
  )
}
