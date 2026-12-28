import type { Product } from '../../api/types'
import { Badge } from '../../components/ui'

export const STOCK_FILTERS = [{ value: '', label: 'All' }, { value: 'Low', label: 'Low stock' }]

export const StockCell = ({ product: p }: { product: Product }) => (
  <span className="inline-flex items-center gap-2">
    <span className="font-mono">{p.stock}</span>
    {p.stock <= p.reorderAt && <Badge tone="warn">{p.stock === 0 ? 'Out' : 'Low'}</Badge>}
  </span>
)
