/** Shared application types. Feature-specific types belong under `src/features/<name>/`. */

export type { Database, Enums, Json, Tables, TablesInsert, TablesUpdate } from '@/types/database'

export type UUID = string

export type Timestamps = {
  created_at: string
  updated_at: string
}