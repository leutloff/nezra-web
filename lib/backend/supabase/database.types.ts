
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "industries": {
                  Row: {
                    "id": number,"km_per_day": number,"name_de": string,"name_en": string,"second_tour_end": string | null,"second_tour_start": string | null,"source": string,"tour_end": string,"tour_start": string,"vehicle_class": Database["public"]['Enums']["vehicle_class"],"vehicle_count": number,"work_days": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"km_per_day": number,"name_de": string,"name_en": string,"second_tour_end"?: string | null,"second_tour_start"?: string | null,"source": string,"tour_end": string,"tour_start": string,"vehicle_class": Database["public"]['Enums']["vehicle_class"],"vehicle_count": number,"work_days": (number)[]
                  }
                  Update: {
                    "id"?: never,"km_per_day"?: number,"name_de"?: string,"name_en"?: string,"second_tour_end"?: string | null,"second_tour_start"?: string | null,"source"?: string,"tour_end"?: string,"tour_start"?: string,"vehicle_class"?: Database["public"]['Enums']["vehicle_class"],"vehicle_count"?: number,"work_days"?: (number)[]
                  }
                  Relationships: [
                    
                  ]
                },"quick_checks": {
                  Row: {
                    "base_load_kw": number,"charging_efficiency": number,"constants_version": string,"consumption_kwh_per_100_km": number,"created_at": string,"creation_key": string | null,"decision": string,"grid_limit_kw": number,"id": string,"industry_id": number | null,"km_per_day": number,"max_charging_power_per_vehicle_kw": number,"owner_id": string,"reasons": (string)[],"second_tour_end": string | null,"second_tour_start": string | null,"total_power_kw": number,"tour_end": string,"tour_start": string,"updated_at": string,"vehicle_class": Database["public"]['Enums']["vehicle_class"],"vehicle_count": number,"work_days": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "base_load_kw": number,"charging_efficiency": number,"constants_version": string,"consumption_kwh_per_100_km": number,"created_at"?: string,"creation_key"?: string | null,"decision": string,"grid_limit_kw": number,"id"?: string,"industry_id"?: number | null,"km_per_day": number,"max_charging_power_per_vehicle_kw": number,"owner_id"?: string,"reasons": (string)[],"second_tour_end"?: string | null,"second_tour_start"?: string | null,"total_power_kw": number,"tour_end": string,"tour_start": string,"updated_at"?: string,"vehicle_class": Database["public"]['Enums']["vehicle_class"],"vehicle_count": number,"work_days": (number)[]
                  }
                  Update: {
                    "base_load_kw"?: number,"charging_efficiency"?: number,"constants_version"?: string,"consumption_kwh_per_100_km"?: number,"created_at"?: string,"creation_key"?: string | null,"decision"?: string,"grid_limit_kw"?: number,"id"?: string,"industry_id"?: number | null,"km_per_day"?: number,"max_charging_power_per_vehicle_kw"?: number,"owner_id"?: string,"reasons"?: (string)[],"second_tour_end"?: string | null,"second_tour_start"?: string | null,"total_power_kw"?: number,"tour_end"?: string,"tour_start"?: string,"updated_at"?: string,"vehicle_class"?: Database["public"]['Enums']["vehicle_class"],"vehicle_count"?: number,"work_days"?: (number)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "quick_checks_industry_id_fkey"
      columns: ["industry_id"]
isOneToOne: false
      referencedRelation: "industries"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "health_check":
{ Args: Record<PropertyKey, never>; Returns: string
                           }
          }
          Enums: {
            "vehicle_class": "small-car"|"compact-van"|"large-van"|"refrigerated-van"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "vehicle_class": ["small-car", "compact-van", "large-van", "refrigerated-van"]
          }
        }
} as const
