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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      auth_login_attempts: {
        Row: {
          created_at: string
          email: string
          failed_count: number
          last_failed_at: string | null
          locked_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          failed_count?: number
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          failed_count?: number
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bot_incidents: {
        Row: {
          created_at: string
          detail: NonNullable<Json>
          id: string
          kind: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind?: string
          user_id?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      community_comments: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_event_registrations: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: []
      }
      community_posts: {
        Row: {
          author_name: string
          body: string
          category: string
          created_at: string
          id: string
          tags: string[]
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          category: string
          created_at?: string
          id?: string
          tags?: string[]
          title: string
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          category?: string
          created_at?: string
          id?: string
          tags?: string[]
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      community_reactions: {
        Row: {
          kind: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          post_id: string
          user_id: string
        }
        Update: {
          kind?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_applications: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_applications_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          categories: string[]
          created_at: string
          created_by: string | null
          date_label: string
          description: string
          featured: boolean
          icon: string
          id: string
          participation: string
          prize: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          created_at?: string
          created_by?: string | null
          date_label?: string
          description?: string
          featured?: boolean
          icon?: string
          id?: string
          participation?: string
          prize?: string
          status?: string
          title: string
        }
        Update: {
          categories?: string[]
          created_at?: string
          created_by?: string | null
          date_label?: string
          description?: string
          featured?: boolean
          icon?: string
          id?: string
          participation?: string
          prize?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      course_enrollments: {
        Row: {
          course_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lesson_progress: {
        Row: {
          completed_at: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lesson_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          created_at: string
          description: string
          duration_seconds: number
          id: string
          position: number
          section_id: string
          title: string
          video_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          duration_seconds: number
          id?: string
          position?: number
          section_id: string
          title: string
          video_path: string
        }
        Update: {
          created_at?: string
          description?: string
          duration_seconds?: number
          id?: string
          position?: number
          section_id?: string
          title?: string
          video_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      course_sections: {
        Row: {
          course_id: string
          created_at: string
          id: string
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          position?: number
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          accent: string
          access: string
          category: string
          created_at: string
          description: string
          id: string
          instructor_name: string
          level: string
          owner_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          access?: string
          category: string
          created_at?: string
          description?: string
          id?: string
          instructor_name: string
          level?: string
          owner_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          accent?: string
          access?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          instructor_name?: string
          level?: string
          owner_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_transactions: {
        Row: {
          after_energy: number
          amount: number
          before_energy: number
          created_at: string
          id: string
          meta: NonNullable<Json>
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          after_energy: number
          amount: number
          before_energy: number
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          type: string
          user_id: string
        }
        Update: {
          after_energy?: number
          amount?: number
          before_energy?: number
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          correct_count: number
          created_at: string
          exam_id: string
          id: string
          score: number
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_count: number
          created_at?: string
          exam_id: string
          id?: string
          score: number
          total_questions: number
          user_id: string
        }
        Update: {
          correct_count?: number
          created_at?: string
          exam_id?: string
          id?: string
          score?: number
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_submissions: {
        Row: {
          created_at: string
          exam_id: string
          github_url: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          github_url: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          github_url?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hint_unlocks: {
        Row: {
          created_at: string
          hint_index: number
          id: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hint_index: number
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          hint_index?: number
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: []
      }
      instructor_exam_attempts: {
        Row: {
          correct_count: number
          created_at: string
          exam_id: string | null
          exam_title: string
          id: string
          score: number
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_count: number
          created_at?: string
          exam_id?: string | null
          exam_title: string
          id?: string
          score: number
          total_questions: number
          user_id: string
        }
        Update: {
          correct_count?: number
          created_at?: string
          exam_id?: string | null
          exam_title?: string
          id?: string
          score?: number
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "instructor_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instructor_exam_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_exam_keys: {
        Row: {
          exam_id: string
          questions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          exam_id: string
          questions: NonNullable<Json>
        }
        Update: {
          exam_id?: string
          questions?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "instructor_exam_keys_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: true
            referencedRelation: "instructor_exams"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_exam_submissions: {
        Row: {
          exam_id: string
          feedback: string
          github_url: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          exam_id: string
          feedback?: string
          github_url: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          exam_id?: string
          feedback?: string
          github_url?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_exam_submissions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "instructor_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instructor_exam_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_exams: {
        Row: {
          created_at: string
          description: string
          duration_minutes: number
          id: string
          kind: string
          level: string
          owner_id: string
          question_count: number
          status: string
          tasks: NonNullable<Json>
          technology: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          duration_minutes: number
          id?: string
          kind?: string
          level: string
          owner_id: string
          question_count: number
          status: string
          tasks?: NonNullable<Json>
          technology: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          duration_minutes?: number
          id?: string
          kind?: string
          level?: string
          owner_id?: string
          question_count?: number
          status?: string
          tasks?: NonNullable<Json>
          technology?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_exams_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_written_submissions: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          exam_id: string
          exam_title: string
          feedback: string
          id: string
          questions: NonNullable<Json>
          score: number | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          created_at?: string
          exam_id: string
          exam_title: string
          feedback?: string
          id?: string
          questions: NonNullable<Json>
          score?: number | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          exam_id?: string
          exam_title?: string
          feedback?: string
          id?: string
          questions?: NonNullable<Json>
          score?: number | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_written_submissions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "instructor_exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instructor_written_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applicant_id: string
          cover_note: string
          created_at: string
          cv_path: string
          email: string
          full_name: string
          id: string
          job_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          applicant_id?: string
          cover_note?: string
          created_at?: string
          cv_path: string
          email: string
          full_name: string
          id?: string
          job_id: string
          status?: string
        }
        Update: {
          applicant_id?: string
          cover_note?: string
          created_at?: string
          cv_path?: string
          email?: string
          full_name?: string
          id?: string
          job_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_postings"
            referencedColumns: ["id"]
          },
        ]
      }
      job_postings: {
        Row: {
          company: string
          created_at: string
          description: string
          id: string
          job_type: string
          location: string
          owner_id: string
          requirements: NonNullable<Json>
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company: string
          created_at?: string
          description?: string
          id?: string
          job_type?: string
          location?: string
          owner_id?: string
          requirements?: NonNullable<Json>
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          company?: string
          created_at?: string
          description?: string
          id?: string
          job_type?: string
          location?: string
          owner_id?: string
          requirements?: NonNullable<Json>
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          code: string | null
          coins_earned: number
          completed_at: string
          duration_seconds: number | null
          id: string
          language: string
          lesson_id: string
          level: number
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          coins_earned?: number
          completed_at?: string
          duration_seconds?: number | null
          id?: string
          language: string
          lesson_id: string
          level: number
          user_id: string
          xp_earned?: number
        }
        Update: {
          code?: string | null
          coins_earned?: number
          completed_at?: string
          duration_seconds?: number | null
          id?: string
          language?: string
          lesson_id?: string
          level?: number
          user_id?: string
          xp_earned?: number
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          amount_kurus: number
          created_at: string
          failure_code: string | null
          failure_message: string | null
          fulfilled_at: string | null
          id: string
          merchant_oid: string
          product_id: string
          product_type: string
          provider: string
          provider_total_amount: number | null
          quantity: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_kurus: number
          created_at?: string
          failure_code?: string | null
          failure_message?: string | null
          fulfilled_at?: string | null
          id?: string
          merchant_oid: string
          product_id: string
          product_type: string
          provider?: string
          provider_total_amount?: number | null
          quantity: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_kurus?: number
          created_at?: string
          failure_code?: string | null
          failure_message?: string | null
          fulfilled_at?: string | null
          id?: string
          merchant_oid?: string
          product_id?: string
          product_type?: string
          provider?: string
          provider_total_amount?: number | null
          quantity?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ads_day: string | null
          ads_watched_today: number
          avatar_color: string
          avatar_shape: string
          coins: number
          completed_referrals: number
          created_at: string
          daily_login_streak: number
          email: string | null
          energy: number
          energy_badges_claimed: string[]
          energy_day: string
          energy_updated_at: string
          favorite_language: string | null
          full_name: string | null
          hint_credits: number
          id: string
          is_pro: boolean
          language: string
          last_active_date: string | null
          last_ad_at: string | null
          last_login_at: string
          last_login_reward_date: string | null
          last_spin_at: string | null
          level: number
          longest_streak: number
          max_energy: number
          milestones_claimed: string[]
          month_start: string
          monthly_xp: number
          onboarded: boolean
          pro_expires_at: string | null
          pro_plan: string | null
          pro_started_at: string | null
          pro_trial_used: boolean
          referral_code: string | null
          referral_energy_earned: number
          referral_rewarded: boolean
          referred_by: string | null
          sound_enabled: boolean
          streak: number
          theme: string
          total_energy_gained: number
          total_energy_spent: number
          total_hints_used: number
          updated_at: string
          username: string | null
          week_start: string
          weekly_xp: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          ads_day?: string | null
          ads_watched_today?: number
          avatar_color?: string
          avatar_shape?: string
          coins?: number
          completed_referrals?: number
          created_at?: string
          daily_login_streak?: number
          email?: string | null
          energy?: number
          energy_badges_claimed?: string[]
          energy_day?: string
          energy_updated_at?: string
          favorite_language?: string | null
          full_name?: string | null
          hint_credits?: number
          id: string
          is_pro?: boolean
          language?: string
          last_active_date?: string | null
          last_ad_at?: string | null
          last_login_at?: string
          last_login_reward_date?: string | null
          last_spin_at?: string | null
          level?: number
          longest_streak?: number
          max_energy?: number
          milestones_claimed?: string[]
          month_start?: string
          monthly_xp?: number
          onboarded?: boolean
          pro_expires_at?: string | null
          pro_plan?: string | null
          pro_started_at?: string | null
          pro_trial_used?: boolean
          referral_code?: string | null
          referral_energy_earned?: number
          referral_rewarded?: boolean
          referred_by?: string | null
          sound_enabled?: boolean
          streak?: number
          theme?: string
          total_energy_gained?: number
          total_energy_spent?: number
          total_hints_used?: number
          updated_at?: string
          username?: string | null
          week_start?: string
          weekly_xp?: number
          xp?: number
        }
        Update: {
          ads_day?: string | null
          ads_watched_today?: number
          avatar_color?: string
          avatar_shape?: string
          coins?: number
          completed_referrals?: number
          created_at?: string
          daily_login_streak?: number
          email?: string | null
          energy?: number
          energy_badges_claimed?: string[]
          energy_day?: string
          energy_updated_at?: string
          favorite_language?: string | null
          full_name?: string | null
          hint_credits?: number
          id?: string
          is_pro?: boolean
          language?: string
          last_active_date?: string | null
          last_ad_at?: string | null
          last_login_at?: string
          last_login_reward_date?: string | null
          last_spin_at?: string | null
          level?: number
          longest_streak?: number
          max_energy?: number
          milestones_claimed?: string[]
          month_start?: string
          monthly_xp?: number
          onboarded?: boolean
          pro_expires_at?: string | null
          pro_plan?: string | null
          pro_started_at?: string | null
          pro_trial_used?: boolean
          referral_code?: string | null
          referral_energy_earned?: number
          referral_rewarded?: boolean
          referred_by?: string | null
          sound_enabled?: boolean
          streak?: number
          theme?: string
          total_energy_gained?: number
          total_energy_spent?: number
          total_hints_used?: number
          updated_at?: string
          username?: string | null
          week_start?: string
          weekly_xp?: number
          xp?: number
        }
        Relationships: []
      }
      promo_codes: {
        Row: {
          code: string
          created_at: string
          duration_months: number
          id: string
          is_active: boolean
          max_uses: number
          pro_plan: string
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          duration_months: number
          id?: string
          is_active?: boolean
          max_uses: number
          pro_plan: string
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          duration_months?: number
          id?: string
          is_active?: boolean
          max_uses?: number
          pro_plan?: string
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      promo_redemptions: {
        Row: {
          code: string
          created_at: string
          duration_months: number
          id: string
          pro_plan: string
          promo_code_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          duration_months: number
          id?: string
          pro_plan: string
          promo_code_id: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          duration_months?: number
          id?: string
          pro_plan?: string
          promo_code_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_claims: {
        Row: {
          action_id: string
          claim_date: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          claim_date?: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          action_id?: string
          claim_date?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_projects: {
        Row: {
          category: string
          cover: string
          created_at: string
          demo: string
          description: string
          featured: boolean
          github: string
          id: string
          status: string
          tech: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          cover?: string
          created_at?: string
          demo?: string
          description: string
          featured?: boolean
          github?: string
          id?: string
          status?: string
          tech?: string[]
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          cover?: string
          created_at?: string
          demo?: string
          description?: string
          featured?: boolean
          github?: string
          id?: string
          status?: string
          tech?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_course: { Args: { p_course: string }; Returns: boolean }
      can_manage_job: { Args: { p_job: string }; Returns: boolean }
      can_view_project_cover: { Args: { p_name: string }; Returns: boolean }
      energy_claim_badge: {
        Args: { p_badge_id: string; p_user: string }
        Returns: Json
      }
      energy_claim_daily_login: { Args: { p_user: string }; Returns: Json }
      energy_claim_milestone: {
        Args: { p_id: string; p_user: string }
        Returns: Json
      }
      energy_grant: {
        Args: {
          p_amount: number
          p_meta?: Json
          p_type: string
          p_user: string
        }
        Returns: number
      }
      energy_log: {
        Args: {
          p_after: number
          p_amount: number
          p_before: number
          p_meta: Json
          p_type: string
          p_user: string
        }
        Returns: undefined
      }
      energy_spend: {
        Args: {
          p_amount: number
          p_meta?: Json
          p_reason: string
          p_user: string
        }
        Returns: {
          ads_day: string | null
          ads_watched_today: number
          avatar_color: string
          avatar_shape: string
          coins: number
          completed_referrals: number
          created_at: string
          daily_login_streak: number
          email: string | null
          energy: number
          energy_badges_claimed: string[]
          energy_day: string
          energy_updated_at: string
          favorite_language: string | null
          full_name: string | null
          hint_credits: number
          id: string
          is_pro: boolean
          language: string
          last_active_date: string | null
          last_ad_at: string | null
          last_login_at: string
          last_login_reward_date: string | null
          last_spin_at: string | null
          level: number
          longest_streak: number
          max_energy: number
          milestones_claimed: string[]
          month_start: string
          monthly_xp: number
          onboarded: boolean
          pro_expires_at: string | null
          pro_plan: string | null
          pro_started_at: string | null
          pro_trial_used: boolean
          referral_code: string | null
          referral_energy_earned: number
          referral_rewarded: boolean
          referred_by: string | null
          sound_enabled: boolean
          streak: number
          theme: string
          total_energy_gained: number
          total_energy_spent: number
          total_hints_used: number
          updated_at: string
          username: string | null
          week_start: string
          weekly_xp: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      energy_spin: { Args: { p_user: string }; Returns: Json }
      energy_sync: {
        Args: { p_user: string }
        Returns: {
          ads_day: string | null
          ads_watched_today: number
          avatar_color: string
          avatar_shape: string
          coins: number
          completed_referrals: number
          created_at: string
          daily_login_streak: number
          email: string | null
          energy: number
          energy_badges_claimed: string[]
          energy_day: string
          energy_updated_at: string
          favorite_language: string | null
          full_name: string | null
          hint_credits: number
          id: string
          is_pro: boolean
          language: string
          last_active_date: string | null
          last_ad_at: string | null
          last_login_at: string
          last_login_reward_date: string | null
          last_spin_at: string | null
          level: number
          longest_streak: number
          max_energy: number
          milestones_claimed: string[]
          month_start: string
          monthly_xp: number
          onboarded: boolean
          pro_expires_at: string | null
          pro_plan: string | null
          pro_started_at: string | null
          pro_trial_used: boolean
          referral_code: string | null
          referral_energy_earned: number
          referral_rewarded: boolean
          referred_by: string | null
          sound_enabled: boolean
          streak: number
          theme: string
          total_energy_gained: number
          total_energy_spent: number
          total_hints_used: number
          updated_at: string
          username: string | null
          week_start: string
          weekly_xp: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      energy_watch_ad: { Args: { p_user: string }; Returns: Json }
      fulfill_paytr_order: {
        Args: {
          p_failure_code?: string
          p_failure_message?: string
          p_merchant_oid: string
          p_status: string
          p_total_amount: number
        }
        Returns: Json
      }
      game_award_badges: { Args: { p_user: string }; Returns: string[] }
      game_complete_lesson: {
        Args: {
          p_code: string
          p_language: string
          p_lesson_id: string
          p_level: number
          p_seconds: number
          p_user: string
        }
        Returns: Json
      }
      game_skip_level: {
        Args: {
          p_language: string
          p_lesson_id: string
          p_level: number
          p_user: string
        }
        Returns: Json
      }
      game_touch_streak: {
        Args: { p_user: string }
        Returns: {
          ads_day: string | null
          ads_watched_today: number
          avatar_color: string
          avatar_shape: string
          coins: number
          completed_referrals: number
          created_at: string
          daily_login_streak: number
          email: string | null
          energy: number
          energy_badges_claimed: string[]
          energy_day: string
          energy_updated_at: string
          favorite_language: string | null
          full_name: string | null
          hint_credits: number
          id: string
          is_pro: boolean
          language: string
          last_active_date: string | null
          last_ad_at: string | null
          last_login_at: string
          last_login_reward_date: string | null
          last_spin_at: string | null
          level: number
          longest_streak: number
          max_energy: number
          milestones_claimed: string[]
          month_start: string
          monthly_xp: number
          onboarded: boolean
          pro_expires_at: string | null
          pro_plan: string | null
          pro_started_at: string | null
          pro_trial_used: boolean
          referral_code: string | null
          referral_energy_earned: number
          referral_rewarded: boolean
          referred_by: string | null
          sound_enabled: boolean
          streak: number
          theme: string
          total_energy_gained: number
          total_energy_spent: number
          total_hints_used: number
          updated_at: string
          username: string | null
          week_start: string
          weekly_xp: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      gen_referral_code: { Args: Record<PropertyKey, never>; Returns: string }
      get_leaderboard: {
        Args: { p_limit?: number; p_scope?: string }
        Returns: {
          avatar_color: string
          avatar_shape: string
          coins: number
          is_pro: boolean
          level: number
          longest_streak: number
          monthly_xp: number
          rank_position: number
          streak: number
          user_id: string
          username: string
          weekly_xp: number
          xp: number
        }[]
      }
      get_public_profile: { Args: { p_username: string }; Returns: Json }
      get_user_projects: {
        Args: { p_user: string }
        Returns: {
          category: string
          cover: string
          created_at: string
          demo: string
          description: string
          featured: boolean
          github: string
          id: string
          status: string
          tech: string[]
          title: string
          updated_at: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      instructor_exam_participant_directory: {
        Args: {
          p_exam_id: string
          p_limit?: number
          p_offset?: number
          p_search?: string
        }
        Returns: Json
      }
      leaderboard_period_start: { Args: { p_at?: string }; Returns: string }
      pro_start_trial: {
        Args: { p_user: string }
        Returns: {
          ads_day: string | null
          ads_watched_today: number
          avatar_color: string
          avatar_shape: string
          coins: number
          completed_referrals: number
          created_at: string
          daily_login_streak: number
          email: string | null
          energy: number
          energy_badges_claimed: string[]
          energy_day: string
          energy_updated_at: string
          favorite_language: string | null
          full_name: string | null
          hint_credits: number
          id: string
          is_pro: boolean
          language: string
          last_active_date: string | null
          last_ad_at: string | null
          last_login_at: string
          last_login_reward_date: string | null
          last_spin_at: string | null
          level: number
          longest_streak: number
          max_energy: number
          milestones_claimed: string[]
          month_start: string
          monthly_xp: number
          onboarded: boolean
          pro_expires_at: string | null
          pro_plan: string | null
          pro_started_at: string | null
          pro_trial_used: boolean
          referral_code: string | null
          referral_energy_earned: number
          referral_rewarded: boolean
          referred_by: string | null
          sound_enabled: boolean
          streak: number
          theme: string
          total_energy_gained: number
          total_energy_spent: number
          total_hints_used: number
          updated_at: string
          username: string | null
          week_start: string
          weekly_xp: number
          xp: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      redeem_promo_code: {
        Args: { p_code: string; p_user: string }
        Returns: Json
      }
      referral_apply: {
        Args: { p_code: string; p_user: string }
        Returns: Json
      }
      referral_check: { Args: { p_user: string }; Returns: Json }
      reward_claim_once: {
        Args: { p_action: string; p_date: string; p_user: string }
        Returns: undefined
      }
      save_instructor_exam: {
        Args: {
          p_admin: boolean
          p_id: string
          p_owner: string
          p_questions: Json
          p_values: Json
        }
        Returns: string
      }
      unlock_lesson_hint: {
        Args: { p_hint_index: number; p_lesson_id: string; p_user: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "ogrenci" | "sirket" | "admin" | "egitmen"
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
      app_role: ["ogrenci", "sirket", "admin", "egitmen"],
    },
  },
} as const
