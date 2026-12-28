import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/api'
import { ROLE_LABEL } from '../../app/nav'
import { FormDrawer } from '../../components/Dialog'
import { Button, Card, PageHeader } from '../../components/ui'
import { useAppDispatch, useAppSelector } from '../../store'
import { userChanged } from '../../store/sessionSlice'

export default function Profile() {
  const user = useAppSelector((s) => s.session.user)
  const dispatch = useAppDispatch()
  const [save] = api.useUpdateMeMutation()
  const [editing, setEditing] = useState(false)
  if (!user) return null
  const facts = [
    ['Email', user.email], ['Role', ROLE_LABEL[user.role]], ['Business', user.tenantName], ['Store', user.storeName],
  ].filter(([, value]) => value)
  return (
    <div className="grid gap-6">
      <PageHeader title="My Profile" note="Your account details.">
        <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit name</Button>
      </PageHeader>
      <Card className="max-w-xl p-5">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-14 place-items-center rounded-full bg-primary font-display text-xl font-bold text-on-primary">
            {user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
          </span>
          <h2 className="min-w-0 text-xl break-words">{user.name}</h2>
        </div>
        <dl className="mt-5 grid gap-3 border-t border-line pt-5 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted">{label}</dt><dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {editing && <FormDrawer title="Edit name" submitLabel="Save name" onClose={() => setEditing(false)}
        fields={[{ name: 'name', label: 'Name', value: user.name }]}
        onSubmit={async (v) => { dispatch(userChanged(await save({ name: String(v.name) }).unwrap())) }} />}
    </div>
  )
}
