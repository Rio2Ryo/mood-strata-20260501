import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('初期画面と空状態を表示する', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: '気分の地層' })).toBeInTheDocument()
    expect(screen.getByText('まだ地層がありません。最初の一層を追加してください。')).toBeInTheDocument()
  })

  it('層を追加し、詳細から編集と削除ができる', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '発見' }))
    await user.clear(screen.getByLabelText('メモ（80文字まで）'))
    await user.type(screen.getByLabelText('メモ（80文字まで）'), 'テストが通った')
    await user.click(screen.getByRole('button', { name: '層を追加' }))

    expect(screen.getByRole('button', { name: /発見テストが通った/ })).toBeInTheDocument()
    expect(screen.getByLabelText('今日のサマリー')).toHaveTextContent('1 層')

    await user.clear(screen.getByLabelText('メモ'))
    await user.type(screen.getByLabelText('メモ'), '本番確認へ進む')
    expect(screen.getByRole('button', { name: /本番確認へ進む/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'この層を削除' }))
    expect(screen.getByText('まだ地層がありません。最初の一層を追加してください。')).toBeInTheDocument()
  })

  it('保存失敗時に警告を表示する', async () => {
    const user = userEvent.setup()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })

    render(<App />)

    await user.type(screen.getByLabelText('メモ（80文字まで）'), '保存できない環境')
    await user.click(screen.getByRole('button', { name: '層を追加' }))

    expect(screen.getByRole('alert')).toHaveTextContent('保存に失敗しました')
  })
})
