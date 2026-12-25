import { z } from 'zod'

import { ISSUE_PRIORITIES } from '@/features/issues/lib/issue-labels'

export const reportIssueFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter a short issue title.')
    .max(120, 'Title is too long.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description is too long.')
    .optional()
    .or(z.literal('')),
  priority: z.enum(ISSUE_PRIORITIES, { message: 'Select a priority.' }),
  reportedAtLocal: z.string().min(1, 'Select when the issue occurred.'),
  photos: z.array(z.instanceof(File)).max(5, 'You can attach up to 5 photos.'),
})

export type ReportIssueFormValues = z.infer<typeof reportIssueFormSchema>

export type IssuesListFilters = {
  search: string
  machineId: string | 'all'
  locationId: string | 'all'
  priority: 'all' | (typeof ISSUE_PRIORITIES)[number]
  status: 'all' | import('@/features/issues/lib/issue-labels').IssueStatus
}

export const ISSUES_PAGE_SIZE = 20