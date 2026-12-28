const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const clock = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })

export const money = (n: number) => inr.format(n)
export const when = (iso: string) => dateTime.format(new Date(iso))
export const time = (ms: number) => clock.format(ms)
export const day = (iso: string) => weekday.format(new Date(iso))
