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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      conflict_analyses: {
        Row: {
          compliance_status: string
          confirmed_conflicts_count: number
          created_at: string
          feature_description: string
          feature_title: string
          id: string
          jurisdictions: string[]
          missing_evidence_count: number
          potential_conflicts_count: number
          result_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          compliance_status?: string
          confirmed_conflicts_count?: number
          created_at?: string
          feature_description: string
          feature_title: string
          id?: string
          jurisdictions?: string[]
          missing_evidence_count?: number
          potential_conflicts_count?: number
          result_json: NonNullable<Json>
        }
        Update: {
          compliance_status?: string
          confirmed_conflicts_count?: number
          created_at?: string
          feature_description?: string
          feature_title?: string
          id?: string
          jurisdictions?: string[]
          missing_evidence_count?: number
          potential_conflicts_count?: number
          result_json?: NonNullable<Json>
        }
        Relationships: []
      }
      legal_documents: {
        Row: {
          created_at: string
          effective_date: string
          id: string
          jurisdiction: string
          raw_text: string
          sector: string
          short_code: string
          source_filename: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_date?: string
          id?: string
          jurisdiction: string
          raw_text?: string
          sector?: string
          short_code: string
          source_filename?: string | null
          title: string
        }
        Update: {
          created_at?: string
          effective_date?: string
          id?: string
          jurisdiction?: string
          raw_text?: string
          sector?: string
          short_code?: string
          source_filename?: string | null
          title?: string
        }
        Relationships: []
      }
      regulation_amendments: {
        Row: {
          change_summary: string
          created_at: string
          id: string
          impact_severity: string
          jurisdiction: string
          law_name: string
          new_text: string
          new_version_label: string
          old_text: string
          old_version_label: string
          section_number: string
        }
        ComputedFields: never
        Insert: {
          change_summary: string
          created_at?: string
          id?: string
          impact_severity?: string
          jurisdiction: string
          law_name: string
          new_text: string
          new_version_label: string
          old_text: string
          old_version_label: string
          section_number: string
        }
        Update: {
          change_summary?: string
          created_at?: string
          id?: string
          impact_severity?: string
          jurisdiction?: string
          law_name?: string
          new_text?: string
          new_version_label?: string
          old_text?: string
          old_version_label?: string
          section_number?: string
        }
        Relationships: []
      }
      statutory_sections: {
        Row: {
          created_at: string
          deadline_hours: number | null
          document_id: string
          heading: string
          id: string
          is_mandatory_right: boolean
          obligation_type: string
          section_number: string
          verbatim_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deadline_hours?: number | null
          document_id: string
          heading: string
          id?: string
          is_mandatory_right?: boolean
          obligation_type?: string
          section_number: string
          verbatim_text: string
        }
        Update: {
          created_at?: string
          deadline_hours?: number | null
          document_id?: string
          heading?: string
          id?: string
          is_mandatory_right?: boolean
          obligation_type?: string
          section_number?: string
          verbatim_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "statutory_sections_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
