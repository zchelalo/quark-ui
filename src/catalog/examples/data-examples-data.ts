import type { ColumnDef } from '@tanstack/react-table'

export interface PersonRow {
  id: string
  name: string
  role: string
  city: string
}

const roles = ['Diseño', 'Frontend', 'Datos', 'Producto', 'Calidad']
const cities = ['Bogotá', 'Medellín', 'Ciudad de México', 'São Paulo']

export const clientPeople: PersonRow[] = Array.from(
  { length: 23 },
  (_, index) => ({
    id: `client-${index + 1}`,
    name: `Persona ${String(index + 1).padStart(2, '0')}`,
    role: roles[index % roles.length] ?? 'Producto',
    city: cities[index % cities.length] ?? 'Bogotá',
  }),
)

export const serverPeople: PersonRow[] = Array.from(
  { length: 45 },
  (_, index) => ({
    id: `server-${index + 1}`,
    name: `Registro ${String(index + 1).padStart(2, '0')}`,
    role: roles[index % roles.length] ?? 'Producto',
    city: cities[index % cities.length] ?? 'Bogotá',
  }),
)

export const cursorPeople: PersonRow[] = Array.from(
  { length: 15 },
  (_, index) => ({
    id: `cursor-${index + 1}`,
    name: `Cursor ${String(index + 1).padStart(2, '0')}`,
    role: roles[index % roles.length] ?? 'Producto',
    city: cities[index % cities.length] ?? 'Bogotá',
  }),
)

export const virtualPeople: PersonRow[] = Array.from(
  { length: 1000 },
  (_, index) => ({
    id: `virtual-${index + 1}`,
    name: `Persona ${String(index + 1).padStart(4, '0')}`,
    role: roles[index % roles.length] ?? 'Producto',
    city: cities[index % cities.length] ?? 'Bogotá',
  }),
)

export const personColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
  { accessorKey: 'city', header: 'Ciudad' },
]

export const cursorColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', enableSorting: false, header: 'Nombre' },
  { accessorKey: 'role', enableSorting: false, header: 'Rol' },
  { accessorKey: 'city', enableSorting: false, header: 'Ciudad' },
]
