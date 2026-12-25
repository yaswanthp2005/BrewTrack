import type { MachineStatus } from '@/components/common/status-badge'

export type SampleMachine = {
  id: string
  name: string
  location: string
  status: MachineStatus
  lastCleanedLabel: string
}

export const sampleMachines: SampleMachine[] = [
  {
    id: 'm-101',
    name: 'Espresso Bar — Floor 2',
    location: 'HQ · Building A',
    status: 'operational',
    lastCleanedLabel: 'Today',
  },
  {
    id: 'm-088',
    name: 'Lobby Brew Station',
    location: 'HQ · Reception',
    status: 'cleaning_due',
    lastCleanedLabel: '4 days ago',
  },
  {
    id: 'm-204',
    name: 'Cafeteria Unit',
    location: 'Plant · East Wing',
    status: 'operational',
    lastCleanedLabel: 'Yesterday',
  },
  {
    id: 'm-142',
    name: 'R&D Kitchen Pod',
    location: 'HQ · Lab 3',
    status: 'attention',
    lastCleanedLabel: '1 week ago',
  },
]

export function getSampleMachine(id: string): SampleMachine | undefined {
  return sampleMachines.find((m) => m.id === id)
}