import { useEffect, useMemo, useState } from 'react'
import './App.css'
import {
  addLayer,
  createLayer,
  deleteLayer,
  moodMeta,
  moodTypes,
  parseLayers,
  serializeLayers,
  summarizeLayers,
  updateLayer,
  type MoodLayer,
  type MoodType,
} from './mood'

const STORAGE_KEY = 'mood-strata-20260501.layers'

function readStoredLayers(): MoodLayer[] {
  try {
    return parseLayers(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
}

function App() {
  const [layers, setLayers] = useState<MoodLayer[]>(() => readStoredLayers())
  const [mood, setMood] = useState<MoodType>('focus')
  const [memo, setMemo] = useState('')
  const [intensity, setIntensity] = useState(3)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [storageWarning, setStorageWarning] = useState('')

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) {
        setLayers(parseLayers(event.newValue))
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  function saveLayers(nextLayers: MoodLayer[]) {
    setLayers(nextLayers)
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeLayers(nextLayers))
      setStorageWarning('')
    } catch {
      setStorageWarning('保存に失敗しました。このブラウザでは記録が残らない可能性があります。')
    }
  }

  const summary = useMemo(() => summarizeLayers(layers), [layers])
  const selectedLayer = layers.find((layer) => layer.id === selectedId) ?? null

  function handleAddLayer() {
    const layer = createLayer({
      id: window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      mood,
      memo,
      intensity,
      createdAt: new Date().toISOString(),
    })
    saveLayers(addLayer(layers, layer))
    setSelectedId(layer.id)
    setMemo('')
  }

  function handleUpdateSelected(patch: Partial<Pick<MoodLayer, 'memo' | 'intensity' | 'mood'>>) {
    if (!selectedLayer) return
    saveLayers(updateLayer(layers, selectedLayer.id, patch))
  }

  function handleDeleteSelected() {
    if (!selectedLayer) return
    saveLayers(deleteLayer(layers, selectedLayer.id))
    setSelectedId(null)
  }

  function handleReset() {
    const ok = window.confirm('今日の地層をすべてリセットしますか？')
    if (!ok) return
    saveLayers([])
    setSelectedId(null)
  }

  return (
    <main className="app-shell">
      <section className="hero-card" aria-labelledby="app-title">
        <div>
          <p className="eyebrow">Mood Strata / 2026-05-01</p>
          <h1 id="app-title">気分の地層</h1>
          <p className="lead">
            今日の集中・停滞・発見を、色と厚みのある“層”として積み上げるミニ記録アプリです。
          </p>
        </div>
        <div className="summary-panel" aria-label="今日のサマリー">
          <span>{summary.count} 層</span>
          <span>合計強度 {summary.totalIntensity}</span>
          <span>平均 {summary.averageIntensity}</span>
        </div>
      </section>

      {storageWarning && <p className="warning" role="alert">{storageWarning}</p>}

      <div className="workspace">
        <section className="control-card" aria-labelledby="add-layer-title">
          <h2 id="add-layer-title">層を追加</h2>

          <fieldset className="mood-grid">
            <legend>今の気分</legend>
            {moodTypes.map((type) => (
              <button
                className={mood === type ? 'mood-chip active' : 'mood-chip'}
                key={type}
                onClick={() => setMood(type)}
                style={{
                  '--chip-color': moodMeta[type].color,
                  '--chip-text': moodMeta[type].textColor,
                } as React.CSSProperties}
                type="button"
                aria-pressed={mood === type}
              >
                {moodMeta[type].label}
              </button>
            ))}
          </fieldset>

          <label className="field-label" htmlFor="intensity">
            強度: {intensity}
          </label>
          <input
            id="intensity"
            max="5"
            min="1"
            onChange={(event) => setIntensity(Number(event.target.value))}
            type="range"
            value={intensity}
          />

          <label className="field-label" htmlFor="memo">
            メモ（80文字まで）
          </label>
          <textarea
            id="memo"
            maxLength={80}
            onChange={(event) => setMemo(event.target.value)}
            placeholder="例: テストが通って一気に進んだ"
            rows={4}
            value={memo}
          />
          <p className="char-count">{memo.trim().length}/80</p>

          <button className="primary-button" onClick={handleAddLayer} type="button">
            層を追加
          </button>
          <button className="ghost-button" disabled={layers.length === 0} onClick={handleReset} type="button">
            今日をリセット
          </button>
        </section>

        <section className="strata-card" aria-labelledby="strata-title">
          <div className="section-heading">
            <h2 id="strata-title">地層ビュー</h2>
            <p>{summary.comment}</p>
          </div>

          <div className="strata" aria-live="polite">
            {layers.length === 0 ? (
              <div className="empty-state">まだ地層がありません。最初の一層を追加してください。</div>
            ) : (
              layers.map((layer) => (
                <button
                  aria-pressed={selectedId === layer.id}
                  className={selectedId === layer.id ? 'strata-layer selected' : 'strata-layer'}
                  key={layer.id}
                  onClick={() => setSelectedId(layer.id)}
                  style={
                    {
                      '--layer-color': moodMeta[layer.mood].color,
                      '--layer-accent': moodMeta[layer.mood].accent,
                      '--layer-text': moodMeta[layer.mood].textColor,
                      '--layer-height': `${44 + layer.intensity * 18}px`,
                    } as React.CSSProperties
                  }
                  type="button"
                >
                  <span>{moodMeta[layer.mood].label}</span>
                  <strong>{layer.memo || 'メモなし'}</strong>
                  <small>{new Date(layer.createdAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}</small>
                </button>
              ))
            )}
          </div>
        </section>

        <aside className="detail-card" aria-labelledby="detail-title">
          <h2 id="detail-title">層の詳細</h2>
          {selectedLayer ? (
            <div className="detail-form">
              <label className="field-label" htmlFor="detail-mood">気分</label>
              <select
                id="detail-mood"
                onChange={(event) => handleUpdateSelected({ mood: event.target.value as MoodType })}
                value={selectedLayer.mood}
              >
                {moodTypes.map((type) => (
                  <option key={type} value={type}>{moodMeta[type].label}</option>
                ))}
              </select>

              <label className="field-label" htmlFor="detail-intensity">
                強度: {selectedLayer.intensity}
              </label>
              <input
                id="detail-intensity"
                max="5"
                min="1"
                onChange={(event) => handleUpdateSelected({ intensity: Number(event.target.value) })}
                type="range"
                value={selectedLayer.intensity}
              />

              <label className="field-label" htmlFor="detail-memo">メモ</label>
              <textarea
                id="detail-memo"
                maxLength={80}
                onChange={(event) => handleUpdateSelected({ memo: event.target.value })}
                rows={4}
                value={selectedLayer.memo}
              />

              <p className="timestamp">
                記録時刻: {new Date(selectedLayer.createdAt).toLocaleString('ja-JP')}
              </p>
              <button className="danger-button" onClick={handleDeleteSelected} type="button">
                この層を削除
              </button>
            </div>
          ) : (
            <p className="muted">地層をクリックすると詳細と編集フォームが表示されます。</p>
          )}
        </aside>
      </div>
    </main>
  )
}

export default App
