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
      admin_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          environment: string
          id: string
          paddle_customer_id: string | null
          paddle_subscription_id: string | null
          price_id: string | null
          product_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_end: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id?: string | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id?: string | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          admin_access_code: string | null
          id: string
          singleton: boolean
          updated_at: string
        }
        Insert: {
          admin_access_code?: string | null
          id?: string
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          admin_access_code?: string | null
          id?: string
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      attendance_logs: {
        Row: {
          created_at: string
          duration_minutes: number | null
          entry_time: string
          exit_time: string | null
          id: string
          library_id: string
          member_id: string
          seat_number: number | null
        }
        Insert: {
          created_at?: string
          duration_minutes?: number | null
          entry_time?: string
          exit_time?: string | null
          id?: string
          library_id: string
          member_id: string
          seat_number?: number | null
        }
        Update: {
          created_at?: string
          duration_minutes?: number | null
          entry_time?: string
          exit_time?: string | null
          id?: string
          library_id?: string
          member_id?: string
          seat_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_logs_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "libraries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_records: {
        Row: {
          amount: number
          billing_type: string
          created_at: string
          description: string | null
          id: string
          library_id: string
          member_id: string
          period_end: string | null
          period_start: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          billing_type?: string
          created_at?: string
          description?: string | null
          id?: string
          library_id: string
          member_id: string
          period_end?: string | null
          period_start?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_type?: string
          created_at?: string
          description?: string | null
          id?: string
          library_id?: string
          member_id?: string
          period_end?: string | null
          period_start?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_records_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "libraries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_users: {
        Row: {
          blocked_user_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          blocked_user_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          blocked_user_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      brand_meetings: {
        Row: {
          booked_by: string | null
          business: string
          created_at: string
          email: string
          id: string
          name: string
          notes: string | null
          phone: string
          scheduled_at: string
          status: string
          topic: string
        }
        Insert: {
          booked_by?: string | null
          business: string
          created_at?: string
          email: string
          id?: string
          name: string
          notes?: string | null
          phone: string
          scheduled_at: string
          status?: string
          topic: string
        }
        Update: {
          booked_by?: string | null
          business?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          scheduled_at?: string
          status?: string
          topic?: string
        }
        Relationships: []
      }
      broadcast_channels: {
        Row: {
          created_at: string
          id: string
          library_id: string | null
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          library_id?: string | null
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          library_id?: string | null
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      broadcast_members: {
        Row: {
          channel_id: string
          id: string
          joined_at: string
          member_id: string
        }
        Insert: {
          channel_id: string
          id?: string
          joined_at?: string
          member_id: string
        }
        Update: {
          channel_id?: string
          id?: string
          joined_at?: string
          member_id?: string
        }
        Relationships: []
      }
      communities: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      community_messages: {
        Row: {
          community_id: string | null
          content: string
          created_at: string
          id: string
          library_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          community_id?: string | null
          content: string
          created_at?: string
          id?: string
          library_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          community_id?: string | null
          content?: string
          created_at?: string
          id?: string
          library_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      earn_app_reviews: {
        Row: {
          app_id: string
          created_at: string | null
          id: string
          rating: number
          review_text: string | null
          user_id: string
        }
        Insert: {
          app_id: string
          created_at?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          user_id: string
        }
        Update: {
          app_id?: string
          created_at?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "earn_app_reviews_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "earn_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      earn_apps: {
        Row: {
          category: string
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          meta_info: string | null
          name: string
          play_store_link: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          meta_info?: string | null
          name: string
          play_store_link?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          meta_info?: string | null
          name?: string
          play_store_link?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          description: string | null
          expense_date: string | null
          id: string
          is_upcoming: boolean
          library_id: string
          title: string
        }
        Insert: {
          amount?: number
          category?: string | null
          created_at?: string
          description?: string | null
          expense_date?: string | null
          id?: string
          is_upcoming?: boolean
          library_id: string
          title: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          description?: string | null
          expense_date?: string | null
          id?: string
          is_upcoming?: boolean
          library_id?: string
          title?: string
        }
        Relationships: []
      }
      feature_interest: {
        Row: {
          created_at: string
          feature_slug: string
          id: string
          notified_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          feature_slug: string
          id?: string
          notified_at?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          feature_slug?: string
          id?: string
          notified_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      hostels: {
        Row: {
          added_by_master: boolean
          address: string | null
          amenities: string[] | null
          city: string | null
          contact_phone: string | null
          created_at: string
          id: string
          images: string[] | null
          is_active: boolean
          latitude: number | null
          longitude: number | null
          name: string
          owner_id: string
          rent: number | null
          updated_at: string
          views: number
        }
        Insert: {
          added_by_master?: boolean
          address?: string | null
          amenities?: string[] | null
          city?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_id: string
          rent?: number | null
          updated_at?: string
          views?: number
        }
        Update: {
          added_by_master?: boolean
          address?: string | null
          amenities?: string[] | null
          city?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_id?: string
          rent?: number | null
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      libraries: {
        Row: {
          about: string | null
          added_by_master: boolean
          address: string | null
          admin_id: string
          amenities: string[] | null
          approval_status: string
          area: string | null
          batches: Json | null
          business_type: string
          city: string | null
          classes: string[] | null
          close_time: string | null
          closing_time: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          discount_info: Json | null
          flag_reason: string | null
          flagged: boolean
          google_maps_link: string | null
          google_review_link: string | null
          hourly_rate: number | null
          id: string
          images: string[] | null
          is_active: boolean | null
          is_verified: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          monthly_rate: number | null
          name: string
          open_time: string | null
          opening_time: string | null
          pin_code: string | null
          pricing_model: string
          rejection_reason: string | null
          shifts: Json | null
          streams: string[] | null
          subjects: string[] | null
          total_seats: number
          updated_at: string
          verified_by_admin: boolean | null
          views: number
          website: string | null
        }
        Insert: {
          about?: string | null
          added_by_master?: boolean
          address?: string | null
          admin_id: string
          amenities?: string[] | null
          approval_status?: string
          area?: string | null
          batches?: Json | null
          business_type?: string
          city?: string | null
          classes?: string[] | null
          close_time?: string | null
          closing_time?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          discount_info?: Json | null
          flag_reason?: string | null
          flagged?: boolean
          google_maps_link?: string | null
          google_review_link?: string | null
          hourly_rate?: number | null
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          monthly_rate?: number | null
          name: string
          open_time?: string | null
          opening_time?: string | null
          pin_code?: string | null
          pricing_model?: string
          rejection_reason?: string | null
          shifts?: Json | null
          streams?: string[] | null
          subjects?: string[] | null
          total_seats?: number
          updated_at?: string
          verified_by_admin?: boolean | null
          views?: number
          website?: string | null
        }
        Update: {
          about?: string | null
          added_by_master?: boolean
          address?: string | null
          admin_id?: string
          amenities?: string[] | null
          approval_status?: string
          area?: string | null
          batches?: Json | null
          business_type?: string
          city?: string | null
          classes?: string[] | null
          close_time?: string | null
          closing_time?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          discount_info?: Json | null
          flag_reason?: string | null
          flagged?: boolean
          google_maps_link?: string | null
          google_review_link?: string | null
          hourly_rate?: number | null
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          monthly_rate?: number | null
          name?: string
          open_time?: string | null
          opening_time?: string | null
          pin_code?: string | null
          pricing_model?: string
          rejection_reason?: string | null
          shifts?: Json | null
          streams?: string[] | null
          subjects?: string[] | null
          total_seats?: number
          updated_at?: string
          verified_by_admin?: boolean | null
          views?: number
          website?: string | null
        }
        Relationships: []
      }
      listing_watchers: {
        Row: {
          created_at: string
          id: string
          last_price: number | null
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_price?: number | null
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_price?: number | null
          listing_id?: string
          user_id?: string
        }
        Relationships: []
      }
      listings: {
        Row: {
          access_code: string | null
          added_by_master: boolean
          address: string | null
          approval_status: string
          area: string | null
          city: string | null
          contact: string | null
          created_at: string | null
          description: string | null
          facilities: string[] | null
          flag_reason: string | null
          flagged: boolean
          google_review_link: string | null
          hide_address: boolean
          hide_contact: boolean
          id: string
          image_url: string | null
          image_urls: string[] | null
          latitude: number | null
          longitude: number | null
          pin_code: string | null
          price: number | null
          rejection_reason: string | null
          sold_at: string | null
          tags: string[] | null
          title: string
          type: string
          user_id: string
          views: number
        }
        Insert: {
          access_code?: string | null
          added_by_master?: boolean
          address?: string | null
          approval_status?: string
          area?: string | null
          city?: string | null
          contact?: string | null
          created_at?: string | null
          description?: string | null
          facilities?: string[] | null
          flag_reason?: string | null
          flagged?: boolean
          google_review_link?: string | null
          hide_address?: boolean
          hide_contact?: boolean
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          latitude?: number | null
          longitude?: number | null
          pin_code?: string | null
          price?: number | null
          rejection_reason?: string | null
          sold_at?: string | null
          tags?: string[] | null
          title: string
          type?: string
          user_id: string
          views?: number
        }
        Update: {
          access_code?: string | null
          added_by_master?: boolean
          address?: string | null
          approval_status?: string
          area?: string | null
          city?: string | null
          contact?: string | null
          created_at?: string | null
          description?: string | null
          facilities?: string[] | null
          flag_reason?: string | null
          flagged?: boolean
          google_review_link?: string | null
          hide_address?: boolean
          hide_contact?: boolean
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          latitude?: number | null
          longitude?: number | null
          pin_code?: string | null
          price?: number | null
          rejection_reason?: string | null
          sold_at?: string | null
          tags?: string[] | null
          title?: string
          type?: string
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      members: {
        Row: {
          created_at: string
          id: string
          joined_at: string
          library_id: string
          name: string
          phone: string
          shift_name: string | null
          status: string
          subscription_end: string | null
          subscription_type: string
          unique_code: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          joined_at?: string
          library_id: string
          name: string
          phone: string
          shift_name?: string | null
          status?: string
          subscription_end?: string | null
          subscription_type?: string
          unique_code?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          joined_at?: string
          library_id?: string
          name?: string
          phone?: string
          shift_name?: string | null
          status?: string
          subscription_end?: string | null
          subscription_type?: string
          unique_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "libraries"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          created_at: string | null
          id: string
          library_id: string | null
          read: boolean | null
          receiver_id: string
          sender_id: string
          text: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          library_id?: string | null
          read?: boolean | null
          receiver_id: string
          sender_id: string
          text: string
        }
        Update: {
          created_at?: string | null
          id?: string
          library_id?: string | null
          read?: boolean | null
          receiver_id?: string
          sender_id?: string
          text?: string
        }
        Relationships: []
      }
      micro_tasks: {
        Row: {
          claimed_by: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          reward: number
          status: string | null
          title: string
          type: string
        }
        Insert: {
          claimed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          reward?: number
          status?: string | null
          title: string
          type?: string
        }
        Update: {
          claimed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          reward?: number
          status?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      pgs: {
        Row: {
          added_by_master: boolean
          address: string | null
          amenities: string[] | null
          city: string | null
          contact_phone: string | null
          created_at: string
          id: string
          images: string[] | null
          is_active: boolean
          latitude: number | null
          longitude: number | null
          name: string
          owner_id: string
          rent: number | null
          updated_at: string
          views: number
        }
        Insert: {
          added_by_master?: boolean
          address?: string | null
          amenities?: string[] | null
          city?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_id: string
          rent?: number | null
          updated_at?: string
          views?: number
        }
        Update: {
          added_by_master?: boolean
          address?: string | null
          amenities?: string[] | null
          city?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_id?: string
          rent?: number | null
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          admin_status: string
          area: string | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          class_name: string | null
          college_name: string | null
          course: string | null
          created_at: string
          display_name: string | null
          education_level: string | null
          gender: string | null
          goals: string[] | null
          hide_address: boolean
          hide_personal_details: boolean
          id: string
          is_blocked: boolean | null
          is_verified: boolean | null
          mohalla: string | null
          onboarding_complete: boolean
          pin_code: string | null
          referral_code: string | null
          referral_count: number | null
          referred_by: string | null
          show_on_leaderboard: boolean
          study_sessions: number
          updated_at: string
          user_id: string
          username: string | null
          wants_growth_help: boolean
          weekly_study_goal: number | null
        }
        Insert: {
          admin_status?: string
          area?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          class_name?: string | null
          college_name?: string | null
          course?: string | null
          created_at?: string
          display_name?: string | null
          education_level?: string | null
          gender?: string | null
          goals?: string[] | null
          hide_address?: boolean
          hide_personal_details?: boolean
          id?: string
          is_blocked?: boolean | null
          is_verified?: boolean | null
          mohalla?: string | null
          onboarding_complete?: boolean
          pin_code?: string | null
          referral_code?: string | null
          referral_count?: number | null
          referred_by?: string | null
          show_on_leaderboard?: boolean
          study_sessions?: number
          updated_at?: string
          user_id: string
          username?: string | null
          wants_growth_help?: boolean
          weekly_study_goal?: number | null
        }
        Update: {
          admin_status?: string
          area?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          class_name?: string | null
          college_name?: string | null
          course?: string | null
          created_at?: string
          display_name?: string | null
          education_level?: string | null
          gender?: string | null
          goals?: string[] | null
          hide_address?: boolean
          hide_personal_details?: boolean
          id?: string
          is_blocked?: boolean | null
          is_verified?: boolean | null
          mohalla?: string | null
          onboarding_complete?: boolean
          pin_code?: string | null
          referral_code?: string | null
          referral_count?: number | null
          referred_by?: string | null
          show_on_leaderboard?: boolean
          study_sessions?: number
          updated_at?: string
          user_id?: string
          username?: string | null
          wants_growth_help?: boolean
          weekly_study_goal?: number | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          created_at: string | null
          id: string
          library_id: string
          rating: number
          text: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          library_id: string
          rating: number
          text?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          library_id?: string
          rating?: number
          text?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      seat_assignments: {
        Row: {
          created_at: string
          id: string
          library_id: string
          member_id: string
          seat_id: string
          shift_name: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          library_id: string
          member_id: string
          seat_id: string
          shift_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          library_id?: string
          member_id?: string
          seat_id?: string
          shift_name?: string | null
        }
        Relationships: []
      }
      seats: {
        Row: {
          created_at: string
          current_member_id: string | null
          id: string
          is_occupied: boolean
          library_id: string
          seat_number: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_member_id?: string | null
          id?: string
          is_occupied?: boolean
          library_id: string
          seat_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_member_id?: string | null
          id?: string
          is_occupied?: boolean
          library_id?: string
          seat_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seats_current_member_id_fkey"
            columns: ["current_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seats_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "libraries"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          address: string | null
          created_at: string | null
          id: string
          library_id: string
          monthly_pay: number | null
          name: string
          phone: string | null
          role: string
          status: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          id?: string
          library_id: string
          monthly_pay?: number | null
          name: string
          phone?: string | null
          role?: string
          status?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          id?: string
          library_id?: string
          monthly_pay?: number | null
          name?: string
          phone?: string | null
          role?: string
          status?: string | null
        }
        Relationships: []
      }
      student_memberships: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          library_id: string
          shift_name: string | null
          start_date: string | null
          status: string
          student_user_id: string
          subscription_type: string
          unique_code: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          library_id: string
          shift_name?: string | null
          start_date?: string | null
          status?: string
          student_user_id: string
          subscription_type?: string
          unique_code?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          library_id?: string
          shift_name?: string | null
          start_date?: string | null
          status?: string
          student_user_id?: string
          subscription_type?: string
          unique_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_memberships_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "libraries"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          aadhaar_url: string | null
          address: string | null
          class_name: string | null
          college_name: string | null
          course: string | null
          created_at: string | null
          father_name: string | null
          id: string
          library_id: string
          mobile: string | null
          name: string
          payment_receipt_url: string | null
          photo_url: string | null
          status: string | null
          unique_id: string
        }
        Insert: {
          aadhaar_url?: string | null
          address?: string | null
          class_name?: string | null
          college_name?: string | null
          course?: string | null
          created_at?: string | null
          father_name?: string | null
          id?: string
          library_id: string
          mobile?: string | null
          name: string
          payment_receipt_url?: string | null
          photo_url?: string | null
          status?: string | null
          unique_id?: string
        }
        Update: {
          aadhaar_url?: string | null
          address?: string | null
          class_name?: string | null
          college_name?: string | null
          course?: string | null
          created_at?: string | null
          father_name?: string | null
          id?: string
          library_id?: string
          mobile?: string | null
          name?: string
          payment_receipt_url?: string | null
          photo_url?: string | null
          status?: string | null
          unique_id?: string
        }
        Relationships: []
      }
      study_buddy_profiles: {
        Row: {
          bio: string | null
          city: string | null
          created_at: string
          goal: string | null
          id: string
          is_active: boolean
          pin_code: string | null
          preferred_time: string | null
          subjects: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          bio?: string | null
          city?: string | null
          created_at?: string
          goal?: string | null
          id?: string
          is_active?: boolean
          pin_code?: string | null
          preferred_time?: string | null
          subjects?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string | null
          city?: string | null
          created_at?: string
          goal?: string | null
          id?: string
          is_active?: boolean
          pin_code?: string | null
          preferred_time?: string | null
          subjects?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_logs: {
        Row: {
          created_at: string | null
          date: string
          hours: number
          id: string
          notes: string | null
          subject: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          date?: string
          hours?: number
          id?: string
          notes?: string | null
          subject?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          hours?: number
          id?: string
          notes?: string | null
          subject?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_timer_settings: {
        Row: {
          break_minutes: number
          cycles: number
          focus_minutes: number
          id: string
          mode: string
          updated_at: string
          user_id: string
        }
        Insert: {
          break_minutes?: number
          cycles?: number
          focus_minutes?: number
          id?: string
          mode: string
          updated_at?: string
          user_id: string
        }
        Update: {
          break_minutes?: number
          cycles?: number
          focus_minutes?: number
          id?: string
          mode?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          accept_token: string | null
          accepted_at: string | null
          created_at: string
          id: string
          invite_code: string | null
          invited_email: string | null
          invited_user_id: string | null
          library_id: string
          owner_id: string
          requested_name: string | null
          requested_phone: string | null
          requested_role: string | null
          role: string
          status: string
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          accept_token?: string | null
          accepted_at?: string | null
          created_at?: string
          id?: string
          invite_code?: string | null
          invited_email?: string | null
          invited_user_id?: string | null
          library_id: string
          owner_id: string
          requested_name?: string | null
          requested_phone?: string | null
          requested_role?: string | null
          role?: string
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          accept_token?: string | null
          accepted_at?: string | null
          created_at?: string
          id?: string
          invite_code?: string | null
          invited_email?: string | null
          invited_user_id?: string | null
          library_id?: string
          owner_id?: string
          requested_name?: string | null
          requested_phone?: string | null
          requested_role?: string | null
          role?: string
          status?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      profiles_public: {
        Row: {
          avatar_url: string | null
          bio: string | null
          city: string | null
          created_at: string | null
          display_name: string | null
          is_verified: boolean | null
          pin_code: string | null
          study_sessions: number | null
          user_id: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string | null
          display_name?: string | null
          is_verified?: boolean | null
          pin_code?: string | null
          study_sessions?: never
          user_id?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string | null
          display_name?: string | null
          is_verified?: boolean | null
          pin_code?: string | null
          study_sessions?: never
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      apply_referral_code: { Args: { _code: string }; Returns: boolean }
      approve_own_admin_status: { Args: never; Returns: undefined }
      count_place_saves: { Args: { _id: string }; Returns: number }
      discover_communities: {
        Args: { _limit?: number }
        Returns: {
          created_at: string
          description: string
          id: string
          name: string
        }[]
      }
      generate_member_code: { Args: { _library_id: string }; Returns: string }
      get_admin_library_ids: { Args: { _admin_id: string }; Returns: string[] }
      get_hostel_phone: { Args: { _hostel_id: string }; Returns: string }
      get_library_phone: { Args: { _library_id: string }; Returns: string }
      get_listing_access_code: {
        Args: { _listing_id: string }
        Returns: string
      }
      get_listing_contact: {
        Args: { _listing_id: string }
        Returns: {
          address: string
          contact: string
        }[]
      }
      get_member_profiles_for_admin: {
        Args: { _library_id: string }
        Returns: {
          avatar_url: string
          bio: string
          city: string
          class_name: string
          college_name: string
          course: string
          display_name: string
          user_id: string
          username: string
        }[]
      }
      get_my_workspace_invites: {
        Args: never
        Returns: {
          accepted_at: string
          created_at: string
          id: string
          invited_email: string
          invited_user_id: string
          library_id: string
          owner_id: string
          requested_name: string
          requested_phone: string
          requested_role: string
          role: string
          status: string
          token_expires_at: string
        }[]
      }
      get_pg_phone: { Args: { _pg_id: string }; Returns: string }
      has_active_admin_subscription:
        | { Args: { _user_id: string }; Returns: boolean }
        | { Args: { _user_id: string; check_env?: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_listing_views: {
        Args: { _listing_id: string }
        Returns: undefined
      }
      increment_place_views: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      is_blocked_by: {
        Args: { _receiver: string; _sender: string }
        Returns: boolean
      }
      is_master_admin: { Args: never; Returns: boolean }
      list_public_profiles: {
        Args: never
        Returns: {
          avatar_url: string
          created_at: string
          display_name: string
          is_verified: boolean
          study_sessions: number
          user_id: string
          username: string
        }[]
      }
      master_decide_admin: {
        Args: { _status: string; _user_id: string }
        Returns: undefined
      }
      master_delete_user_profile: {
        Args: { _user_id: string }
        Returns: undefined
      }
      master_launch_feature: {
        Args: { _slug: string; _title: string }
        Returns: number
      }
      master_set_profile_blocked: {
        Args: { _blocked: boolean; _user_id: string }
        Returns: undefined
      }
      owns_broadcast_channel: {
        Args: { _channel_id: string; _user_id: string }
        Returns: boolean
      }
      save_my_onboarding_profile: {
        Args: { _profile: Json }
        Returns: undefined
      }
      search_public_discovery: {
        Args: { _limit?: number; _q: string }
        Returns: {
          city: string
          id: string
          image: string
          is_verified: boolean
          kind: string
          pin_code: string
          price: number
          subtitle: string
          title: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "student"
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
      app_role: ["admin", "student"],
    },
  },
} as const
