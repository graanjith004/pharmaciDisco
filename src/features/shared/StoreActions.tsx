import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/api'
import type { Store } from '../../api/types'
import { FormDrawer } from '../../components/Dialog'
import { Button, IconButton } from '../../components/ui'
import { useNotify } from '../../hooks'

export const storeFields = (s?: Store) => [
  { name: 'name', label: 'Store name', value: s?.name, placeholder: 'ABC Pharmacy Anna Nagar' },
  { name: 'city', label: 'City', value: s?.city, placeholder: 'Chennai' },
]

export function StoreActions({ store, canEdit }: { store: Store; canEdit?: boolean }) {
  const [update, { isLoading }] = api.useUpdateStoreMutation()
  const [editing, setEditing] = useState(false)
  const notify = useNotify()
  const next = store.status === 'Active' ? 'Inactive' : 'Active'
  return (
    <span className="flex items-center justify-end gap-1">
      {canEdit && <IconButton icon={Pencil} label={`Edit ${store.name}`} onClick={() => setEditing(true)} />}
      <Button size="sm" variant="secondary" busy={isLoading}
        onClick={() => notify(update({ id: store.id, status: next }).unwrap(), `${store.name} is now ${next}`)}>
        {store.status === 'Active' ? 'Deactivate' : 'Activate'}
      </Button>
      {editing && <FormDrawer title="Edit store" submitLabel="Save store" fields={storeFields(store)} onClose={() => setEditing(false)}
        onSubmit={(v) => update({ id: store.id, ...v }).unwrap()} />}
    </span>
  )
}
