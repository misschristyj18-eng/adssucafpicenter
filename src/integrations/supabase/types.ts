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
      activity: {
        Row: {
          action: string
          created_at: string
          details: string
          id: number
          role: string
          user_id: string | null
          user_name: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: string
          id?: number
          role?: string
          user_id?: string | null
          user_name?: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: string
          id?: number
          role?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: []
      }
      alert_config: {
        Row: {
          days_before_expiry: number
          id: number
          monitor_batch_ids: number[]
          monitor_product_ids: number[]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          days_before_expiry?: number
          id?: number
          monitor_batch_ids?: number[]
          monitor_product_ids?: number[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          days_before_expiry?: number
          id?: number
          monitor_batch_ids?: number[]
          monitor_product_ids?: number[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string
          created_at: string
          id: number
          is_demo: boolean
          title: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: number
          is_demo?: boolean
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: number
          is_demo?: boolean
          title?: string
        }
        Relationships: []
      }
      batches: {
        Row: {
          batch_code: string
          created_at: string
          exp_date: string
          id: number
          is_spoiled: boolean
          mfg_date: string
          product_id: number
          qr_url: string | null
          quantity: number
          spoiled_at: string | null
          spoiled_qty: number
        }
        Insert: {
          batch_code: string
          created_at?: string
          exp_date: string
          id?: number
          is_spoiled?: boolean
          mfg_date: string
          product_id: number
          qr_url?: string | null
          quantity?: number
          spoiled_at?: string | null
          spoiled_qty?: number
        }
        Update: {
          batch_code?: string
          created_at?: string
          exp_date?: string
          id?: number
          is_spoiled?: boolean
          mfg_date?: string
          product_id?: number
          qr_url?: string | null
          quantity?: number
          spoiled_at?: string | null
          spoiled_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "batches_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_votes: {
        Row: {
          id: number
          idea_id: number
          user_id: string
        }
        Insert: {
          id?: number
          idea_id: number
          user_id: string
        }
        Update: {
          id?: number
          idea_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_votes_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "idea_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ideas: {
        Row: {
          author_id: string
          author_name: string
          created_at: string
          description: string
          id: number
          status: string
          title: string
        }
        Insert: {
          author_id: string
          author_name?: string
          created_at?: string
          description?: string
          id?: number
          status?: string
          title: string
        }
        Update: {
          author_id?: string
          author_name?: string
          created_at?: string
          description?: string
          id?: number
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ideas_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          created_at: string
          email: string
          id: number
          message: string
          msme_name: string
          needed_by: string | null
          product_name: string | null
          quantity: number | null
          status: Database["public"]["Enums"]["inquiry_status"]
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: number
          message: string
          msme_name: string
          needed_by?: string | null
          product_name?: string | null
          quantity?: number | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: number
          message?: string
          msme_name?: string
          needed_by?: string | null
          product_name?: string | null
          quantity?: number | null
          status?: Database["public"]["Enums"]["inquiry_status"]
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journey_steps: {
        Row: {
          description: string
          id: number
          product_id: number
          step_number: number
          title: string
        }
        Insert: {
          description?: string
          id?: number
          product_id: number
          step_number: number
          title: string
        }
        Update: {
          description?: string
          id?: number
          product_id?: number
          step_number?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "journey_steps_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: number
          is_read: boolean
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: number
          is_read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: number
          is_read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: number
          key: string | null
          link: string | null
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          key?: string | null
          link?: string | null
          message: string
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          key?: string | null
          link?: string | null
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          batch_id: number | null
          code: string
          completed_at: string | null
          created_at: string
          customer_id: string
          customer_name: string
          discount_amount: number
          id: number
          payment_method: string
          payment_status: string
          product_id: number
          quantity: number
          status: Database["public"]["Enums"]["order_status"]
          type: Database["public"]["Enums"]["order_type"]
          voucher_code: string | null
        }
        Insert: {
          batch_id?: number | null
          code?: string
          completed_at?: string | null
          created_at?: string
          customer_id: string
          customer_name?: string
          discount_amount?: number
          id?: number
          payment_method?: string
          payment_status?: string
          product_id: number
          quantity: number
          status?: Database["public"]["Enums"]["order_status"]
          type?: Database["public"]["Enums"]["order_type"]
          voucher_code?: string | null
        }
        Update: {
          batch_id?: number | null
          code?: string
          completed_at?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          discount_amount?: number
          id?: number
          payment_method?: string
          payment_status?: string
          product_id?: number
          quantity?: number
          status?: Database["public"]["Enums"]["order_status"]
          type?: Database["public"]["Enums"]["order_type"]
          voucher_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          created_at: string
          description: string
          farmer_source: string | null
          featured: boolean
          gallery: string[]
          id: number
          image_url: string | null
          name: string
          preorder_goal: number
          price: number
          shelf_life_days: number
          source_location: string | null
          source_material: string | null
          status: Database["public"]["Enums"]["product_status"]
          stock: number
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          farmer_source?: string | null
          featured?: boolean
          gallery?: string[]
          id?: number
          image_url?: string | null
          name: string
          preorder_goal?: number
          price: number
          shelf_life_days?: number
          source_location?: string | null
          source_material?: string | null
          status?: Database["public"]["Enums"]["product_status"]
          stock?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          farmer_source?: string | null
          featured?: boolean
          gallery?: string[]
          id?: number
          image_url?: string | null
          name?: string
          preorder_goal?: number
          price?: number
          shelf_life_days?: number
          source_location?: string | null
          source_material?: string | null
          status?: Database["public"]["Enums"]["product_status"]
          stock?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string
          id: string
          name?: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          id: number
          product_id: number
          rating: number
          reviewer_name: string
          user_id: string
        }
        Insert: {
          comment: string
          created_at?: string
          id?: number
          product_id: number
          rating: number
          reviewer_name?: string
          user_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: number
          product_id?: number
          rating?: number
          reviewer_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          value: string
        }
        Insert: {
          key: string
          value?: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vouchers: {
        Row: {
          code: string
          created_at: string
          discount_percentage: number
          id: number
          is_active: boolean
        }
        Insert: {
          code: string
          created_at?: string
          discount_percentage: number
          id?: number
          is_active?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          discount_percentage?: number
          id?: number
          is_active?: boolean
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          created_at: string
          id: number
          product_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          product_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          product_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_user_id_fkey"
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
      _chat_partner_roles: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      _check_low_stock: { Args: { _ids: number[] }; Returns: undefined }
      _log: { Args: { _action: string; _details: string }; Returns: undefined }
      _notify: {
        Args: {
          _key: string
          _link: string
          _message: string
          _roles: Database["public"]["Enums"]["app_role"][]
          _title: string
          _type: string
          _user_ids: string[]
        }
        Returns: undefined
      }
      _require: {
        Args: { _roles: Database["public"]["Enums"]["app_role"][] }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      add_announcement: {
        Args: { p_body: string; p_title: string }
        Returns: undefined
      }
      add_idea: {
        Args: { p_description: string; p_title: string }
        Returns: undefined
      }
      add_review: {
        Args: { p_comment: string; p_product_id: number; p_rating: number }
        Returns: undefined
      }
      adjust_stock: {
        Args: { p_delta?: number; p_product_id: number; p_set?: number }
        Returns: undefined
      }
      allocate_order: {
        Args: { p_batch_id: number; p_order_id: number }
        Returns: undefined
      }
      cancel_order: { Args: { p_order_id: number }; Returns: undefined }
      chat_contacts: {
        Args: never
        Returns: {
          id: string
          last_at: string
          last_message: string
          name: string
          role: Database["public"]["Enums"]["app_role"]
          unread: number
        }[]
      }
      check_voucher: { Args: { p_code: string }; Returns: Json }
      complete_by_code: { Args: { p_code: string }; Returns: undefined }
      create_batch: {
        Args: {
          p_exp_date?: string
          p_mfg_date: string
          p_product_id: number
          p_quantity: number
        }
        Returns: string
      }
      create_bulk_request: {
        Args: {
          p_msme_name: string
          p_needed_by: string
          p_notes: string
          p_product_id: number
          p_quantity: number
        }
        Returns: undefined
      }
      create_inquiry: {
        Args: { p_message: string; p_msme_name: string }
        Returns: undefined
      }
      create_order: {
        Args: {
          p_items: Json
          p_payment_method?: string
          p_type?: Database["public"]["Enums"]["order_type"]
          p_voucher_code?: string
        }
        Returns: string
      }
      delete_announcement: { Args: { p_id: number }; Returns: undefined }
      delete_product: { Args: { p_id: number }; Returns: undefined }
      expiring_batches: {
        Args: never
        Returns: {
          batch_code: string
          created_at: string
          exp_date: string
          id: number
          is_spoiled: boolean
          mfg_date: string
          product_id: number
          qr_url: string | null
          quantity: number
          spoiled_at: string | null
          spoiled_qty: number
        }[]
        SetofOptions: {
          from: "*"
          to: "batches"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_impact: { Args: never; Returns: Json }
      get_stats: { Args: never; Returns: Json }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_ideas: {
        Args: never
        Returns: {
          author_name: string
          created_at: string
          description: string
          id: number
          status: string
          title: string
          votes: number
        }[]
      }
      list_users: {
        Args: never
        Returns: {
          created_at: string
          email: string
          id: string
          name: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      log_login: { Args: never; Returns: undefined }
      log_spoiled: { Args: { p_batch_id: number }; Returns: number }
      mark_thread_read: { Args: { p_other: string }; Returns: undefined }
      my_role: { Args: never; Returns: Database["public"]["Enums"]["app_role"] }
      preorder_counts: {
        Args: never
        Returns: {
          product_id: number
          qty: number
        }[]
      }
      product_popularity: {
        Args: never
        Returns: {
          product_id: number
          qty: number
        }[]
      }
      save_product: { Args: { p: Json; p_id: number }; Returns: number }
      save_site: { Args: { p: Json }; Returns: undefined }
      save_voucher: {
        Args: { p_code: string; p_percent: number }
        Returns: number
      }
      send_message: {
        Args: { p_content: string; p_receiver: string }
        Returns: {
          content: string
          created_at: string
          id: number
          is_read: boolean
          receiver_id: string
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_alert_config: {
        Args: { p_batch_ids: number[]; p_days: number; p_product_ids: number[] }
        Returns: undefined
      }
      set_idea_status: {
        Args: { p_id: number; p_status: string }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      set_voucher_active: {
        Args: { p_active: boolean; p_id: number }
        Returns: undefined
      }
      sync_expiry: { Args: never; Returns: undefined }
      toggle_vote: { Args: { p_idea_id: number }; Returns: boolean }
      update_inquiry_status: {
        Args: {
          p_id: number
          p_status: Database["public"]["Enums"]["inquiry_status"]
        }
        Returns: undefined
      }
      update_order_status: {
        Args: {
          p_order_id: number
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "ADMIN" | "STAFF" | "PROD_STAFF" | "CUSTOMER" | "MSME"
      inquiry_status: "PENDING" | "REVIEWED" | "REPLIED"
      order_status: "PENDING" | "PROCESSING" | "READY" | "COMPLETED"
      order_type: "REGULAR" | "PRE_ORDER"
      product_status: "MARKET_READY" | "PILOT" | "RESEARCH"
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
      app_role: ["ADMIN", "STAFF", "PROD_STAFF", "CUSTOMER", "MSME"],
      inquiry_status: ["PENDING", "REVIEWED", "REPLIED"],
      order_status: ["PENDING", "PROCESSING", "READY", "COMPLETED"],
      order_type: ["REGULAR", "PRE_ORDER"],
      product_status: ["MARKET_READY", "PILOT", "RESEARCH"],
    },
  },
} as const
