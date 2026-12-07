import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ApplicationList from './ApplicationList'
import type { Application } from './types'

// An in-memory stand-in for the API, so these tests run the real hook, list,
// modal and form together and only the network is fake.
const api = vi.hoisted(() => ({ rows: [] as Application[], request: vi.fn() }))
vi.mock('./api/client', () => ({ request: api.request }))

const row = (id: number, overrides: Partial<Application>): Application => ({
  id,
  company: 'Acme',
  role: 'Engineer',
  status: 'Applied',
  date_applied: '2026-01-01',
  interview_date: null,
  notes: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
})

beforeEach(() => {
  localStorage.clear()
  api.rows = [
    row(1, { company: 'Acme', role: 'Frontend Engineer', date_applied: '2026-03-01' }),
    row(2, { company: 'Globex', role: 'Staff Engineer', status: 'Interview', date_applied: '2026-01-15', interview_date: '2026-04-10' }),
    row(3, { company: 'Initech', role: 'Designer', status: 'Offer', date_applied: '2026-02-01' }),
  ]
  api.request.mockReset().mockImplementation(async (path: string, { method = 'GET', body }: { method?: string; body?: Application } = {}) => {
    const id = Number(path.split('/')[2])
    if (method === 'POST') api.rows = [...api.rows, row(99, body!)]
    if (method === 'PATCH') api.rows = api.rows.map((r) => (r.id === id ? { ...r, ...body } : r))
    if (method === 'DELETE') api.rows = api.rows.filter((r) => r.id !== id)
    return method === 'GET' ? api.rows : undefined
  })
})

// The list renders both a card and a table row for each record (CSS decides
// which one shows), so a record's name can match twice; take the first.
const openRecord = (user: ReturnType<typeof userEvent.setup>, company: string) =>
  user.click(screen.getAllByRole('button', { name: company })[0])
const showsRecord = (company: string) => screen.queryAllByRole('button', { name: company }).length > 0

async function renderList() {
  const user = userEvent.setup()
  render(<ApplicationList base="/applications" />)
  await screen.findByText('3 total')
  return user
}

describe('ApplicationList', () => {
  it('shows the records and a per-status summary', async () => {
    await renderList()
    expect(showsRecord('Acme') && showsRecord('Globex') && showsRecord('Initech')).toBe(true)
    expect(screen.getByText('Interview: 1')).toBeInTheDocument()
    expect(screen.getByText('Rejected: 0')).toBeInTheDocument()
  })

  it('says so when there are no records at all', async () => {
    api.rows = []
    render(<ApplicationList base="/applications" />)
    expect(await screen.findByText('No records yet.')).toBeInTheDocument()
  })

  it('filters by search and says when nothing matches', async () => {
    const user = await renderList()
    await user.type(screen.getByPlaceholderText('Search company or role'), 'glob')
    expect(showsRecord('Globex')).toBe(true)
    expect(showsRecord('Acme')).toBe(false)
    await user.clear(screen.getByPlaceholderText('Search company or role'))
    await user.type(screen.getByPlaceholderText('Search company or role'), 'zzz')
    expect(screen.getByText('Nothing matches this filter.')).toBeInTheDocument()
  })

  it('opens a record in a modal, and Escape closes it', async () => {
    const user = await renderList()
    await openRecord(user, 'Globex')
    const dialog = screen.getByRole('dialog', { name: 'Globex' })
    expect(within(dialog).getByLabelText('Role')).toHaveValue('Staff Engineer')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('saves an edit by sending the whole record, so the interview date survives', async () => {
    const user = await renderList()
    await openRecord(user, 'Globex')
    const dialog = screen.getByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Role'))
    await user.type(within(dialog).getByLabelText('Role'), 'Principal Engineer')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(api.request).toHaveBeenCalledWith(
      '/applications/2',
      expect.objectContaining({
        method: 'PATCH',
        body: expect.objectContaining({ role: 'Principal Engineer', status: 'Interview', interview_date: '2026-04-10' }),
      }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getAllByText('Principal Engineer').length).toBeGreaterThan(0)
  })

  it('moves a record to another status right away and keeps the modal open', async () => {
    const user = await renderList()
    await openRecord(user, 'Globex')
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Offer' }))

    expect(api.request).toHaveBeenCalledWith(
      '/applications/2',
      expect.objectContaining({ method: 'PATCH', body: expect.objectContaining({ status: 'Offer', role: 'Staff Engineer', interview_date: '2026-04-10' }) }),
    )
    await screen.findByText('Offer: 2')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('deletes only after confirmation, then closes the modal', async () => {
    const user = await renderList()
    await openRecord(user, 'Initech')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(api.request).not.toHaveBeenCalledWith('/applications/3', expect.anything())

    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    expect(api.request).toHaveBeenCalledWith('/applications/3', { method: 'DELETE' })
    await screen.findByText('2 total')
    expect(showsRecord('Initech')).toBe(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('adds a record, starting at the first status', async () => {
    const user = await renderList()
    await user.click(screen.getByRole('button', { name: 'Add' }))
    const dialog = screen.getByRole('dialog', { name: 'Add record' })
    await user.type(within(dialog).getByLabelText('Company'), 'Umbrella')
    await user.type(within(dialog).getByLabelText('Role'), 'Platform Engineer')
    await user.click(within(dialog).getByRole('button', { name: 'Add' }))

    expect(api.request).toHaveBeenCalledWith(
      '/applications',
      expect.objectContaining({ method: 'POST', body: expect.objectContaining({ company: 'Umbrella', status: 'Applied', interview_date: null }) }),
    )
    await screen.findByText('4 total')
    expect(showsRecord('Umbrella')).toBe(true)
  })

  it('shows a failed save inside the form and keeps the modal open', async () => {
    const user = await renderList()
    await openRecord(user, 'Acme')
    api.request.mockRejectedValueOnce(new Error('company is required'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('company is required')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('alerts when a move fails, since there is no form to show it in', async () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    const user = await renderList()
    await openRecord(user, 'Acme')
    api.request.mockRejectedValueOnce(new Error('Server down'))
    await user.click(within(screen.getByRole('dialog')).getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Offer' }))
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Server down'))
  })
})
