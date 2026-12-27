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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          entity: string
          entity_id: string | null
          id: number
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity: string
          entity_id?: string | null
          id?: number
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity?: string
          entity_id?: string | null
          id?: number
        }
        Relationships: []
      }
      check_in_tokens: {
        Row: {
          checked_in_at: string | null
          checked_in_by: string | null
          id: string
          reservation_id: string
          token: string
        }
        Insert: {
          checked_in_at?: string | null
          checked_in_by?: string | null
          id?: string
          reservation_id: string
          token: string
        }
        Update: {
          checked_in_at?: string | null
          checked_in_by?: string | null
          id?: string
          reservation_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_in_tokens_checked_in_by_fkey"
            columns: ["checked_in_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_in_tokens_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      facilities: {
        Row: {
          capacity: number | null
          description: string
          id: string
          image_path: string | null
          location: string
          name: string
          rate_php: number | null
          slug: string
          sort: number
          status: Database["public"]["Enums"]["facility_status"]
          type: Database["public"]["Enums"]["facility_type"]
        }
        Insert: {
          capacity?: number | null
          description?: string
          id?: string
          image_path?: string | null
          location: string
          name: string
          rate_php?: number | null
          slug: string
          sort?: number
          status?: Database["public"]["Enums"]["facility_status"]
          type: Database["public"]["Enums"]["facility_type"]
        }
        Update: {
          capacity?: number | null
          description?: string
          id?: string
          image_path?: string | null
          location?: string
          name?: string
          rate_php?: number | null
          slug?: string
          sort?: number
          status?: Database["public"]["Enums"]["facility_status"]
          type?: Database["public"]["Enums"]["facility_type"]
        }
        Relationships: []
      }
      facility_blocks: {
        Row: {
          created_at: string
          created_by: string | null
          facility_id: string
          id: string
          period: unknown
          reason: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          facility_id: string
          id?: string
          period: unknown
          reason?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          facility_id?: string
          id?: string
          period?: unknown
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "facility_blocks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facility_blocks_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
        ]
      }
      facility_hours: {
        Row: {
          block_minutes: number
          closes: string
          facility_id: string
          id: string
          opens: string
          weekday: number
        }
        Insert: {
          block_minutes?: number
          closes: string
          facility_id: string
          id?: string
          opens: string
          weekday: number
        }
        Update: {
          block_minutes?: number
          closes?: string
          facility_id?: string
          id?: string
          opens?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "facility_hours_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      reservation_items: {
        Row: {
          facility_id: string
          id: string
          period: unknown
          reservation_id: string
          status: Database["public"]["Enums"]["reservation_status"]
        }
        Insert: {
          facility_id: string
          id?: string
          period: unknown
          reservation_id: string
          status?: Database["public"]["Enums"]["reservation_status"]
        }
        Update: {
          facility_id?: string
          id?: string
          period?: unknown
          reservation_id?: string
          status?: Database["public"]["Enums"]["reservation_status"]
        }
        Relationships: [
          {
            foreignKeyName: "reservation_items_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_items_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          booking_date: string
          code: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          discount_php: number
          id: string
          payment_ref: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          status: Database["public"]["Enums"]["reservation_status"]
          subtotal_php: number
          total_php: number
          updated_at: string
          user_id: string
        }
        Insert: {
          booking_date: string
          code: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          discount_php?: number
          id?: string
          payment_ref?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          status?: Database["public"]["Enums"]["reservation_status"]
          subtotal_php?: number
          total_php?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_date?: string
          code?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          discount_php?: number
          id?: string
          payment_ref?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          status?: Database["public"]["Enums"]["reservation_status"]
          subtotal_php?: number
          total_php?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_reservation: {
        Args: { p_id: string; p_note?: string }
        Returns: undefined
      }
      check_in: { Args: { p_token: string }; Returns: string }
      create_block: {
        Args: {
          p_end: string
          p_facility_id: string
          p_reason: string
          p_start: string
        }
        Returns: string
      }
      create_blocks: {
        Args: {
          p_facility_id: string
          p_ranges: Json
          p_reason: string
        }
        Returns: undefined
      }
      delete_block: { Args: { p_id: string }; Returns: undefined }
      create_reservation: {
        Args: { p_booking_date: string; p_items: Json; p_payment_ref?: string }
        Returns: {
          code: string
          id: string
          total_php: number
        }[]
      }
      decide_reservation: {
        Args: {
          p_decision: Database["public"]["Enums"]["reservation_status"]
          p_id: string
          p_note?: string
        }
        Returns: undefined
      }
      get_availability: {
        Args: { p_date: string }
        Returns: {
          block_end: string
          block_start: string
          facility_id: string
          slug: string
          state: string
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      undo_check_in: { Args: { p_id: string }; Returns: undefined }
      unverify_payment: { Args: { p_id: string }; Returns: undefined }
      verify_payment: { Args: { p_id: string }; Returns: undefined }
    }
    Enums: {
      facility_status: "available" | "unavailable" | "maintenance"
      facility_type: "basketball" | "volleyball" | "pickleball" | "football"
      payment_status: "not_required" | "unpaid" | "submitted" | "verified"
      reservation_status:
        | "pending"
        | "approved"
        | "rejected"
        | "cancelled"
        | "completed"
      user_role: "student" | "staff" | "board" | "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      facility_status: ["available", "unavailable", "maintenance"],
      facility_type: ["basketball", "volleyball", "pickleball", "football"],
      payment_status: ["not_required", "unpaid", "submitted", "verified"],
      reservation_status: [
        "pending",
        "approved",
        "rejected",
        "cancelled",
        "completed",
      ],
      user_role: ["student", "staff", "board", "admin"],
    },
  },
} as const
