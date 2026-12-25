/**
 * BrewTrack Supabase schema types.
 * Regenerate after schema changes with the Supabase CLI, e.g.:
 *   supabase gen types typescript --project-id <ref> -o src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      attachments: {
        Row: {
          id: string
          machine_id: string
          cleaning_log_id: string | null
          maintenance_record_id: string | null
          issue_id: string | null
          uploaded_by: string
          file_path: string
          file_name: string
          content_type: string | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          cleaning_log_id?: string | null
          maintenance_record_id?: string | null
          issue_id?: string | null
          uploaded_by: string
          file_path: string
          file_name: string
          content_type?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          cleaning_log_id?: string | null
          maintenance_record_id?: string | null
          issue_id?: string | null
          uploaded_by?: string
          file_path?: string
          file_name?: string
          content_type?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'attachments_cleaning_log_id_fkey'
            columns: ['cleaning_log_id']
            isOneToOne: false
            referencedRelation: 'cleaning_logs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attachments_issue_id_fkey'
            columns: ['issue_id']
            isOneToOne: false
            referencedRelation: 'issues'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attachments_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attachments_maintenance_record_id_fkey'
            columns: ['maintenance_record_id']
            isOneToOne: false
            referencedRelation: 'maintenance_records'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attachments_uploaded_by_fkey'
            columns: ['uploaded_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      cleaning_tasks: {
        Row: {
          id: string
          machine_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          due_at: string
          status: Database['public']['Enums']['cleaning_task_status']
          dedupe_key: string
          cleaning_log_id: string | null
          assigned_staff_id: string | null
          generated_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          machine_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          due_at: string
          status?: Database['public']['Enums']['cleaning_task_status']
          dedupe_key: string
          cleaning_log_id?: string | null
          assigned_staff_id?: string | null
          generated_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          machine_id?: string
          cleaning_type?: Database['public']['Enums']['cleaning_type']
          due_at?: string
          status?: Database['public']['Enums']['cleaning_task_status']
          dedupe_key?: string
          cleaning_log_id?: string | null
          assigned_staff_id?: string | null
          generated_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cleaning_tasks_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
        ]
      }
      machine_model_cleaning_defaults: {
        Row: {
          machine_model_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          interval_preset: Database['public']['Enums']['cleaning_interval_preset']
          interval_days: number
          reminder_days_before: number
          is_enabled: boolean
          updated_at: string
        }
        Insert: {
          machine_model_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          interval_preset?: Database['public']['Enums']['cleaning_interval_preset']
          interval_days: number
          reminder_days_before?: number
          is_enabled?: boolean
          updated_at?: string
        }
        Update: {
          machine_model_id?: string
          cleaning_type?: Database['public']['Enums']['cleaning_type']
          interval_preset?: Database['public']['Enums']['cleaning_interval_preset']
          interval_days?: number
          reminder_days_before?: number
          is_enabled?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'machine_model_cleaning_defaults_machine_model_id_fkey'
            columns: ['machine_model_id']
            isOneToOne: false
            referencedRelation: 'machine_models'
            referencedColumns: ['id']
          },
        ]
      }
      machine_cleaning_schedules: {
        Row: {
          machine_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          interval_days: number
          interval_preset: Database['public']['Enums']['cleaning_interval_preset']
          assigned_staff_id: string | null
          reminder_days_before: number
          last_cleaned_at: string | null
          next_due_at: string | null
          updated_at: string
        }
        Insert: {
          machine_id: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          interval_days: number
          interval_preset?: Database['public']['Enums']['cleaning_interval_preset']
          assigned_staff_id?: string | null
          reminder_days_before?: number
          last_cleaned_at?: string | null
          next_due_at?: string | null
          updated_at?: string
        }
        Update: {
          machine_id?: string
          cleaning_type?: Database['public']['Enums']['cleaning_type']
          interval_days?: number
          interval_preset?: Database['public']['Enums']['cleaning_interval_preset']
          assigned_staff_id?: string | null
          reminder_days_before?: number
          last_cleaned_at?: string | null
          next_due_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'machine_cleaning_schedules_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
        ]
      }
      cleaning_checklists: {
        Row: {
          id: string
          machine_model_id: string | null
          cleaning_type: Database['public']['Enums']['cleaning_type']
          task_name: string
          display_order: number
          is_required: boolean
          created_at: string
        }
        Insert: {
          id?: string
          machine_model_id?: string | null
          cleaning_type: Database['public']['Enums']['cleaning_type']
          task_name: string
          display_order?: number
          is_required?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          machine_model_id?: string | null
          cleaning_type?: Database['public']['Enums']['cleaning_type']
          task_name?: string
          display_order?: number
          is_required?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cleaning_checklists_machine_model_id_fkey'
            columns: ['machine_model_id']
            isOneToOne: false
            referencedRelation: 'machine_models'
            referencedColumns: ['id']
          },
        ]
      }
      cleaning_log_items: {
        Row: {
          id: string
          cleaning_log_id: string
          checklist_item_id: string
          is_completed: boolean
        }
        Insert: {
          id?: string
          cleaning_log_id: string
          checklist_item_id: string
          is_completed?: boolean
        }
        Update: {
          id?: string
          cleaning_log_id?: string
          checklist_item_id?: string
          is_completed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'cleaning_log_items_checklist_item_id_fkey'
            columns: ['checklist_item_id']
            isOneToOne: false
            referencedRelation: 'cleaning_checklists'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cleaning_log_items_cleaning_log_id_fkey'
            columns: ['cleaning_log_id']
            isOneToOne: false
            referencedRelation: 'cleaning_logs'
            referencedColumns: ['id']
          },
        ]
      }
      cleaning_logs: {
        Row: {
          id: string
          machine_id: string
          performed_by: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          cleaned_at: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          performed_by: string
          cleaning_type: Database['public']['Enums']['cleaning_type']
          cleaned_at?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          performed_by?: string
          cleaning_type?: Database['public']['Enums']['cleaning_type']
          cleaned_at?: string
          notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cleaning_logs_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cleaning_logs_performed_by_fkey'
            columns: ['performed_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      issue_activities: {
        Row: {
          id: string
          issue_id: string
          actor_id: string | null
          activity_type: string
          message: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          issue_id: string
          actor_id?: string | null
          activity_type: string
          message?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          issue_id?: string
          actor_id?: string | null
          activity_type?: string
          message?: string | null
          metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'issue_activities_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'issue_activities_issue_id_fkey'
            columns: ['issue_id']
            isOneToOne: false
            referencedRelation: 'issues'
            referencedColumns: ['id']
          },
        ]
      }
      issues: {
        Row: {
          id: string
          machine_id: string
          reported_by: string
          assigned_to: string | null
          title: string
          description: string | null
          priority: Database['public']['Enums']['task_priority']
          status: Database['public']['Enums']['issue_status']
          resolved_at: string | null
          reported_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          reported_by: string
          assigned_to?: string | null
          title: string
          description?: string | null
          priority?: Database['public']['Enums']['task_priority']
          status?: Database['public']['Enums']['issue_status']
          resolved_at?: string | null
          reported_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          reported_by?: string
          assigned_to?: string | null
          title?: string
          description?: string | null
          priority?: Database['public']['Enums']['task_priority']
          status?: Database['public']['Enums']['issue_status']
          resolved_at?: string | null
          reported_at?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'issues_assigned_to_fkey'
            columns: ['assigned_to']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'issues_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'issues_reported_by_fkey'
            columns: ['reported_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      locations: {
        Row: {
          id: string
          name: string
          address: string | null
          city: string | null
          state: string | null
          country: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          address?: string | null
          city?: string | null
          state?: string | null
          country?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          address?: string | null
          city?: string | null
          state?: string | null
          country?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      machine_models: {
        Row: {
          id: string
          brand: string
          model_name: string
          description: string | null
          default_cleaning_interval_days: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          brand: string
          model_name: string
          description?: string | null
          default_cleaning_interval_days?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          brand?: string
          model_name?: string
          description?: string | null
          default_cleaning_interval_days?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      machines: {
        Row: {
          id: string
          machine_code: string
          name: string
          model_id: string
          location_id: string
          serial_number: string | null
          installation_date: string | null
          status: Database['public']['Enums']['machine_status']
          last_cleaned_at: string | null
          next_cleaning_at: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          machine_code: string
          name: string
          model_id: string
          location_id: string
          serial_number?: string | null
          installation_date?: string | null
          status?: Database['public']['Enums']['machine_status']
          last_cleaned_at?: string | null
          next_cleaning_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          machine_code?: string
          name?: string
          model_id?: string
          location_id?: string
          serial_number?: string | null
          installation_date?: string | null
          status?: Database['public']['Enums']['machine_status']
          last_cleaned_at?: string | null
          next_cleaning_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'machines_location_id_fkey'
            columns: ['location_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'machines_model_id_fkey'
            columns: ['model_id']
            isOneToOne: false
            referencedRelation: 'machine_models'
            referencedColumns: ['id']
          },
        ]
      }
      machine_downtime_events: {
        Row: {
          id: string
          machine_id: string
          started_at: string
          ended_at: string | null
          reason: string
          issue_id: string | null
          maintenance_task_id: string | null
          started_by: string | null
          ended_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          started_at?: string
          ended_at?: string | null
          reason: string
          issue_id?: string | null
          maintenance_task_id?: string | null
          started_by?: string | null
          ended_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          started_at?: string
          ended_at?: string | null
          reason?: string
          issue_id?: string | null
          maintenance_task_id?: string | null
          started_by?: string | null
          ended_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'machine_downtime_events_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
        ]
      }
      machine_status_events: {
        Row: {
          id: string
          machine_id: string
          previous_status: Database['public']['Enums']['machine_status'] | null
          new_status: Database['public']['Enums']['machine_status']
          note: string | null
          changed_by: string | null
          issue_id: string | null
          maintenance_task_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          previous_status?: Database['public']['Enums']['machine_status'] | null
          new_status: Database['public']['Enums']['machine_status']
          note?: string | null
          changed_by?: string | null
          issue_id?: string | null
          maintenance_task_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          previous_status?: Database['public']['Enums']['machine_status'] | null
          new_status?: Database['public']['Enums']['machine_status']
          note?: string | null
          changed_by?: string | null
          issue_id?: string | null
          maintenance_task_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'machine_status_events_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
        ]
      }
      maintenance_records: {
        Row: {
          id: string
          machine_id: string
          performed_by: string
          maintenance_task_id: string | null
          service_type: string
          description: string | null
          serviced_at: string
          cost: number | null
          parts_replaced: string | null
          service_provider: string | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          performed_by: string
          maintenance_task_id?: string | null
          service_type: string
          description?: string | null
          serviced_at?: string
          cost?: number | null
          parts_replaced?: string | null
          service_provider?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          performed_by?: string
          maintenance_task_id?: string | null
          service_type?: string
          description?: string | null
          serviced_at?: string
          cost?: number | null
          parts_replaced?: string | null
          service_provider?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'maintenance_records_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'maintenance_records_maintenance_task_id_fkey'
            columns: ['maintenance_task_id']
            isOneToOne: false
            referencedRelation: 'maintenance_tasks'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'maintenance_records_performed_by_fkey'
            columns: ['performed_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      maintenance_tasks: {
        Row: {
          id: string
          machine_id: string
          assigned_to: string | null
          title: string
          description: string | null
          due_date: string | null
          priority: Database['public']['Enums']['task_priority']
          status: Database['public']['Enums']['maintenance_task_status']
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          assigned_to?: string | null
          title: string
          description?: string | null
          due_date?: string | null
          priority?: Database['public']['Enums']['task_priority']
          status?: Database['public']['Enums']['maintenance_task_status']
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          assigned_to?: string | null
          title?: string
          description?: string | null
          due_date?: string | null
          priority?: Database['public']['Enums']['task_priority']
          status?: Database['public']['Enums']['maintenance_task_status']
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'maintenance_tasks_assigned_to_fkey'
            columns: ['assigned_to']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'maintenance_tasks_machine_id_fkey'
            columns: ['machine_id']
            isOneToOne: false
            referencedRelation: 'machines'
            referencedColumns: ['id']
          },
        ]
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string | null
          type: Database['public']['Enums']['notification_type']
          reference_id: string | null
          dedupe_key: string | null
          link_path: string | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message?: string | null
          type?: Database['public']['Enums']['notification_type']
          reference_id?: string | null
          dedupe_key?: string | null
          link_path?: string | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string | null
          type?: Database['public']['Enums']['notification_type']
          reference_id?: string | null
          dedupe_key?: string | null
          link_path?: string | null
          is_read?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      app_settings: {
        Row: {
          id: number
          organization_name: string
          support_email: string | null
          default_timezone: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: number
          organization_name?: string
          support_email?: string | null
          default_timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          organization_name?: string
          support_email?: string | null
          default_timezone?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'app_settings_updated_by_fkey'
            columns: ['updated_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      audit_logs: {
        Row: {
          id: string
          created_at: string
          actor_id: string | null
          action: Database['public']['Enums']['audit_action']
          entity_type: string
          entity_id: string | null
          summary: string
          metadata: Json
        }
        Insert: {
          id?: string
          created_at?: string
          actor_id?: string | null
          action: Database['public']['Enums']['audit_action']
          entity_type: string
          entity_id?: string | null
          summary: string
          metadata?: Json
        }
        Update: {
          id?: string
          created_at?: string
          actor_id?: string | null
          action?: Database['public']['Enums']['audit_action']
          entity_type?: string
          entity_id?: string | null
          summary?: string
          metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      notification_preferences: {
        Row: {
          user_id: string
          notification_type: Database['public']['Enums']['notification_type']
          in_app_enabled: boolean
          updated_at: string
        }
        Insert: {
          user_id: string
          notification_type: Database['public']['Enums']['notification_type']
          in_app_enabled?: boolean
          updated_at?: string
        }
        Update: {
          user_id?: string
          notification_type?: Database['public']['Enums']['notification_type']
          in_app_enabled?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notification_preferences_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          id: string
          full_name: string | null
          email: string
          role: Database['public']['Enums']['user_role']
          avatar_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          email: string
          role?: Database['public']['Enums']['user_role']
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          email?: string
          role?: Database['public']['Enums']['user_role']
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      compute_next_cleaning_at: {
        Args: {
          p_cleaned_at: string
          p_machine_id: string
        }
        Returns: string
      }
      ensure_machine_cleaning_schedules: {
        Args: { p_machine_id: string }
        Returns: undefined
      }
      create_cleaning_log: {
        Args: {
          p_machine_id: string
          p_cleaning_type: Database['public']['Enums']['cleaning_type']
          p_cleaned_at?: string
          p_notes?: string
          p_checklist_items?: Json
        }
        Returns: string
      }
      get_my_role: {
        Args: Record<string, never>
        Returns: Database['public']['Enums']['user_role']
      }
      is_active_user: { Args: Record<string, never>; Returns: boolean }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      is_cleaning_staff: { Args: Record<string, never>; Returns: boolean }
      is_employee: { Args: Record<string, never>; Returns: boolean }
      is_technician: { Args: Record<string, never>; Returns: boolean }
      log_issue_activity: {
        Args: {
          p_issue_id: string
          p_type: string
          p_message?: string
          p_metadata?: Json
        }
        Returns: string
      }
      set_machine_operational_status: {
        Args: {
          p_machine_id: string
          p_status: Database['public']['Enums']['machine_status']
          p_note?: string
          p_issue_id?: string
          p_maintenance_task_id?: string
        }
        Returns: undefined
      }
      admin_save_model_cleaning_default: {
        Args: {
          p_model_id: string
          p_cleaning_type: Database['public']['Enums']['cleaning_type']
          p_preset: Database['public']['Enums']['cleaning_interval_preset']
          p_interval_days?: number
          p_reminder_days_before?: number
          p_is_enabled?: boolean
        }
        Returns: undefined
      }
      admin_save_machine_cleaning_schedule: {
        Args: {
          p_machine_id: string
          p_cleaning_type: Database['public']['Enums']['cleaning_type']
          p_preset: Database['public']['Enums']['cleaning_interval_preset']
          p_interval_days?: number
          p_next_due_at?: string
          p_assigned_staff_id?: string
          p_reminder_days_before?: number
        }
        Returns: undefined
      }
      run_scheduled_brewtrack_jobs: {
        Args: Record<string, never>
        Returns: undefined
      }
      get_dashboard_summary: {
        Args: Record<string, never>
        Returns: Json
      }
      get_dashboard_attention: {
        Args: { p_limit?: number }
        Returns: Json
      }
      get_dashboard_upcoming_cleaning: {
        Args: { p_limit?: number; p_staff_id?: string }
        Returns: Json
      }
      get_dashboard_recent_activity: {
        Args: { p_limit?: number }
        Returns: Json
      }
      get_dashboard_analytics: {
        Args: {
          p_date_from: string
          p_date_to: string
          p_location_id?: string
          p_machine_id?: string
          p_cleaning_type?: Database['public']['Enums']['cleaning_type']
        }
        Returns: Json
      }
    }
    Enums: {
      audit_action:
        | 'machine_created'
        | 'machine_updated'
        | 'machine_location_changed'
        | 'machine_status_changed'
        | 'cleaning_log_created'
        | 'maintenance_record_created'
        | 'issue_assigned'
        | 'issue_resolved'
        | 'user_updated'
        | 'role_changed'
      cleaning_interval_preset: 'daily' | 'weekly' | 'monthly' | 'custom'
      cleaning_task_status: 'pending' | 'completed' | 'cancelled'
      cleaning_type: 'routine' | 'deep' | 'descale' | 'sanitation' | 'other'
      issue_status:
        | 'open'
        | 'acknowledged'
        | 'in_progress'
        | 'resolved'
        | 'closed'
      machine_status: 'operational' | 'under_maintenance' | 'inactive'
      maintenance_task_status:
        | 'pending'
        | 'in_progress'
        | 'completed'
        | 'cancelled'
      notification_type:
        | 'cleaning_due'
        | 'cleaning_overdue'
        | 'maintenance_due'
        | 'maintenance_assigned'
        | 'maintenance_completed'
        | 'issue_assigned'
        | 'issue_reported'
        | 'issue_update'
        | 'machine_unavailable'
        | 'general'
      task_priority: 'low' | 'medium' | 'high' | 'urgent'
      user_role: 'admin' | 'cleaning_staff' | 'technician' | 'employee'
    }
    CompositeTypes: Record<string, never>
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

export type Enums<T extends keyof Database['public']['Enums']> =
  Database['public']['Enums'][T]