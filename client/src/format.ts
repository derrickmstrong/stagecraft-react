// Dates are 'YYYY-MM-DD'. Appending a time makes JS parse them as local
// midnight; without it they parse as UTC and can display a day early.
export const formatDate = (date: string | null) => (date ? new Date(`${date}T00:00`).toLocaleDateString() : '—')
