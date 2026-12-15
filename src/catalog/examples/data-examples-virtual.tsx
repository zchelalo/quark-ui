import {
  personColumns,
  virtualPeople,
} from '@/catalog/examples/data-examples-data'
import { DataTable } from '@/components/organisms/data-table'

export function VirtualTableExample() {
  return (
    <DataTable
      columns={personColumns}
      data={virtualPeople}
      getRowId={(row) => row.id}
      pageSizeOptions={[100, 1000]}
      tableLabel="Personas (virtual)"
      virtualization={{ estimateRowHeight: 48, maxHeight: 320 }}
    />
  )
}
