export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      availability_exceptions: {
        Row: {
          created_at: string
          end_time: string | null
          exception_date: string
          exception_type: string
          id: string
          merchant_id: string
          reason: string | null
          staff_id: string | null
          start_time: string | null
        }
        Insert: {
          created_at?: string
          end_time?: string | null
          exception_date: string
          exception_type: string
          id?: string
          merchant_id: string
          reason?: string | null
          staff_id?: string | null
          start_time?: string | null
        }
        Update: {
          created_at?: string
          end_time?: string | null
          exception_date?: string
          exception_type?: string
          id?: string
          merchant_id?: string
          reason?: string | null
          staff_id?: string | null
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "availability_exceptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_exceptions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean | null
          merchant_id: string
          staff_id: string | null
          start_time: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean | null
          merchant_id: string
          staff_id?: string | null
          start_time: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean | null
          merchant_id?: string
          staff_id?: string | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_rules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_activity: {
        Row: {
          activity_type: string
          booking_id: string
          created_at: string
          description: string | null
          id: string
          merchant_id: string
        }
        Insert: {
          activity_type: string
          booking_id: string
          created_at?: string
          description?: string | null
          id?: string
          merchant_id: string
        }
        Update: {
          activity_type?: string
          booking_id?: string
          created_at?: string
          description?: string | null
          id?: string
          merchant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_activity_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_activity_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_payments: {
        Row: {
          amount_cents: number
          booking_id: string
          created_at: string
          id: string
          merchant_id: string
          notes: string | null
          payment_date: string
          payment_method: string
          reference: string | null
        }
        Insert: {
          amount_cents?: number
          booking_id: string
          created_at?: string
          id?: string
          merchant_id: string
          notes?: string | null
          payment_date?: string
          payment_method?: string
          reference?: string | null
        }
        Update: {
          amount_cents?: number
          booking_id?: string
          created_at?: string
          id?: string
          merchant_id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_payments_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          amount_paid_cents: number
          cancellation_reason: string | null
          cancelled_at: string | null
          contact_id: string | null
          created_at: string
          currency: string | null
          deposit_paid_cents: number | null
          ends_at: string
          id: string
          internal_notes: string | null
          merchant_id: string
          notes: string | null
          payment_status: string | null
          paystack_payment_url: string | null
          paystack_reference: string | null
          price_cents: number | null
          reminder_sent_24h: boolean
          reminder_sent_2h: boolean
          reminder_sent_at: string | null
          rescheduled_from_id: string | null
          service_id: string | null
          source: string | null
          staff_id: string | null
          starts_at: string
          status: string
          updated_at: string
        }
        Insert: {
          amount_paid_cents?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          deposit_paid_cents?: number | null
          ends_at: string
          id?: string
          internal_notes?: string | null
          merchant_id: string
          notes?: string | null
          payment_status?: string | null
          paystack_payment_url?: string | null
          paystack_reference?: string | null
          price_cents?: number | null
          reminder_sent_24h?: boolean
          reminder_sent_2h?: boolean
          reminder_sent_at?: string | null
          rescheduled_from_id?: string | null
          service_id?: string | null
          source?: string | null
          staff_id?: string | null
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_paid_cents?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          deposit_paid_cents?: number | null
          ends_at?: string
          id?: string
          internal_notes?: string | null
          merchant_id?: string
          notes?: string | null
          payment_status?: string | null
          paystack_payment_url?: string | null
          paystack_reference?: string | null
          price_cents?: number | null
          reminder_sent_24h?: boolean
          reminder_sent_2h?: boolean
          reminder_sent_at?: string | null
          rescheduled_from_id?: string | null
          service_id?: string | null
          source?: string | null
          staff_id?: string | null
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          is_blocked: boolean | null
          last_visit_at: string | null
          merchant_id: string
          name: string
          no_show_count: number
          notes: string | null
          phone: string | null
          tags: string[] | null
          total_bookings: number | null
          total_spent_cents: number | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_blocked?: boolean | null
          last_visit_at?: string | null
          merchant_id: string
          name: string
          no_show_count?: number
          notes?: string | null
          phone?: string | null
          tags?: string[] | null
          total_bookings?: number | null
          total_spent_cents?: number | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_blocked?: boolean | null
          last_visit_at?: string | null
          merchant_id?: string
          name?: string
          no_show_count?: number
          notes?: string | null
          phone?: string | null
          tags?: string[] | null
          total_bookings?: number | null
          total_spent_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_availability_defaults: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean
          merchant_id: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time?: string
          id?: string
          is_active?: boolean
          merchant_id: string
          start_time?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean
          merchant_id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_availability_defaults_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_settings: {
        Row: {
          category: string
          created_at: string
          id: string
          merchant_id: string
          settings: Json
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          merchant_id: string
          settings?: Json
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          merchant_id?: string
          settings?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_settings_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          about: string | null
          address: string | null
          auto_confirm: boolean
          booking_confirmation_message: string | null
          booking_page_description: string | null
          booking_page_title: string | null
          brand_color: string | null
          business_name: string
          cancellation_policy: string | null
          city: string | null
          country: string | null
          created_at: string
          currency: string
          email: string
          id: string
          logo_url: string | null
          max_advance_days: number
          min_advance_notice_minutes: number
          owner_user_id: string | null
          phone: string | null
          postal_code: string | null
          province: string | null
          slug: string
          timezone: string
          trading_name: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          about?: string | null
          address?: string | null
          auto_confirm?: boolean
          booking_confirmation_message?: string | null
          booking_page_description?: string | null
          booking_page_title?: string | null
          brand_color?: string | null
          business_name: string
          cancellation_policy?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email: string
          id?: string
          logo_url?: string | null
          max_advance_days?: number
          min_advance_notice_minutes?: number
          owner_user_id?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          slug: string
          timezone?: string
          trading_name?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          about?: string | null
          address?: string | null
          auto_confirm?: boolean
          booking_confirmation_message?: string | null
          booking_page_description?: string | null
          booking_page_title?: string | null
          brand_color?: string | null
          business_name?: string
          cancellation_policy?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email?: string
          id?: string
          logo_url?: string | null
          max_advance_days?: number
          min_advance_notice_minutes?: number
          owner_user_id?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          slug?: string
          timezone?: string
          trading_name?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean | null
          merchant_id: string
          related_booking_id: string | null
          title: string
          type: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          merchant_id: string
          related_booking_id?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          merchant_id?: string
          related_booking_id?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_related_booking_id_fkey"
            columns: ["related_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      service_staff: {
        Row: {
          service_id: string
          staff_id: string
        }
        Insert: {
          service_id: string
          staff_id: string
        }
        Update: {
          service_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_staff_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_staff_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          booking_link: string
          buffer_after_minutes: number | null
          buffer_before_minutes: number | null
          category: string | null
          color: string | null
          created_at: string
          currency: string
          deposit_cents: number | null
          description: string | null
          duration_minutes: number
          id: string
          image_url: string | null
          is_active: boolean | null
          max_advance_days: number | null
          merchant_id: string
          min_notice_minutes: number | null
          name: string
          price_cents: number
          requires_deposit: boolean | null
          updated_at: string
        }
        Insert: {
          booking_link: string
          buffer_after_minutes?: number | null
          buffer_before_minutes?: number | null
          category?: string | null
          color?: string | null
          created_at?: string
          currency?: string
          deposit_cents?: number | null
          description?: string | null
          duration_minutes?: number
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_advance_days?: number | null
          merchant_id: string
          min_notice_minutes?: number | null
          name: string
          price_cents?: number
          requires_deposit?: boolean | null
          updated_at?: string
        }
        Update: {
          booking_link?: string
          buffer_after_minutes?: number | null
          buffer_before_minutes?: number | null
          category?: string | null
          color?: string | null
          created_at?: string
          currency?: string
          deposit_cents?: number | null
          description?: string | null
          duration_minutes?: number
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_advance_days?: number | null
          merchant_id?: string
          min_notice_minutes?: number | null
          name?: string
          price_cents?: number
          requires_deposit?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      slot_holds: {
        Row: {
          created_at: string
          ends_at: string
          expires_at: string
          id: string
          merchant_id: string
          service_id: string
          session_token: string
          staff_id: string | null
          starts_at: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          expires_at: string
          id?: string
          merchant_id: string
          service_id: string
          session_token: string
          staff_id?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          expires_at?: string
          id?: string
          merchant_id?: string
          service_id?: string
          session_token?: string
          staff_id?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "slot_holds_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_holds_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_holds_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          avatar_url: string | null
          bio: string | null
          color: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean | null
          is_bookable: boolean | null
          merchant_id: string
          phone: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          color?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_active?: boolean | null
          is_bookable?: boolean | null
          merchant_id: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          color?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          is_bookable?: boolean | null
          merchant_id?: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      time_off: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          merchant_id: string
          reason: string | null
          staff_id: string | null
          starts_at: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          merchant_id: string
          reason?: string | null
          staff_id?: string | null
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          merchant_id?: string
          reason?: string | null
          staff_id?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_off_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_off_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_merchant_owner: { Args: { _merchant_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
