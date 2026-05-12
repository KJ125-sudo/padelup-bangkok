export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          initials: string;
          level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
          rating: number;
          games_played: number;
          preferred_court_id: string | null;
          avatar: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          initials: string;
          level?: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
          rating?: number;
          games_played?: number;
          preferred_court_id?: string | null;
          avatar?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      venues: {
        Row: {
          id: string;
          name: string;
          area: string;
          courts: number;
          price_per_hour: number;
          lat: number;
          lng: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          area: string;
          courts: number;
          price_per_hour: number;
          lat: number;
          lng: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['venues']['Insert']>;
        Relationships: [];
      };
      games: {
        Row: {
          id: string;
          venue_id: string;
          host_id: string;
          starts_at: string;
          duration_mins: number;
          skill: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
          player_rating_required: number;
          max_players: number;
          status: 'open' | 'full' | 'completed' | 'cancelled';
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          venue_id: string;
          host_id: string;
          starts_at: string;
          duration_mins: number;
          skill: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
          player_rating_required: number;
          max_players: number;
          status?: 'open' | 'full' | 'completed' | 'cancelled';
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['games']['Insert']>;
        Relationships: [];
      };
      game_players: {
        Row: {
          id: string;
          game_id: string;
          user_id: string;
          role: 'host' | 'player';
          payment_status: 'not_required' | 'pending' | 'paid' | 'failed' | 'refunded';
          checked_in_at: string | null;
          attendance_status: 'pending' | 'checked_in' | 'missed' | 'excused';
          no_show_recorded_at: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          user_id: string;
          role?: 'host' | 'player';
          payment_status?: 'not_required' | 'pending' | 'paid' | 'failed' | 'refunded';
          checked_in_at?: string | null;
          attendance_status?: 'pending' | 'checked_in' | 'missed' | 'excused';
          no_show_recorded_at?: string | null;
          joined_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_players']['Insert']>;
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          game_id: string;
          user_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          user_id: string;
          body: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['chat_messages']['Insert']>;
        Relationships: [];
      };
      game_scores: {
        Row: {
          id: string;
          game_id: string;
          submitted_by: string;
          score_text: string;
          format: 'best-of-3' | 'one-set' | 'tie-break';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          submitted_by: string;
          score_text: string;
          format: 'best-of-3' | 'one-set' | 'tie-break';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_scores']['Insert']>;
        Relationships: [];
      };
      game_opposition_ratings: {
        Row: {
          id: string;
          game_id: string;
          rater_id: string;
          rated_user_id: string;
          rating: 'soft' | 'balanced' | 'strong';
          delta: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          rater_id: string;
          rated_user_id: string;
          rating: 'soft' | 'balanced' | 'strong';
          delta?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_opposition_ratings']['Insert']>;
        Relationships: [];
      };
      rating_events: {
        Row: {
          id: string;
          user_id: string;
          source_game_id: string | null;
          reason: string;
          delta: number;
          note: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_game_id?: string | null;
          reason: string;
          delta: number;
          note?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['rating_events']['Insert']>;
        Relationships: [];
      };
      friendships: {
        Row: {
          id: string;
          requester_id: string;
          addressee_id: string;
          status: 'pending' | 'accepted' | 'removed' | 'blocked';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          addressee_id: string;
          status?: 'pending' | 'accepted' | 'removed' | 'blocked';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['friendships']['Insert']>;
        Relationships: [];
      };
      game_invites: {
        Row: {
          id: string;
          game_id: string;
          inviter_id: string;
          invitee_id: string;
          status: 'pending' | 'accepted' | 'declined' | 'cancelled';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          inviter_id: string;
          invitee_id: string;
          status?: 'pending' | 'accepted' | 'declined' | 'cancelled';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_invites']['Insert']>;
        Relationships: [];
      };
      payment_records: {
        Row: {
          id: string;
          game_id: string;
          user_id: string;
          amount: number;
          currency: string;
          provider: string;
          provider_reference: string;
          status: 'created' | 'succeeded' | 'failed' | 'refunded';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          user_id: string;
          amount: number;
          currency?: string;
          provider?: string;
          provider_reference: string;
          status?: 'created' | 'succeeded' | 'failed' | 'refunded';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payment_records']['Insert']>;
        Relationships: [];
      };
      game_reminders: {
        Row: {
          id: string;
          game_id: string;
          user_id: string;
          minutes_before: number;
          enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          user_id: string;
          minutes_before?: number;
          enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_reminders']['Insert']>;
        Relationships: [];
      };
      game_bookings: {
        Row: {
          id: string;
          game_id: string;
          reference: string;
          status: 'held' | 'confirmed' | 'cancelled';
          provider: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          reference: string;
          status?: 'held' | 'confirmed' | 'cancelled';
          provider?: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_bookings']['Insert']>;
        Relationships: [];
      };
      game_court_slots: {
        Row: {
          id: string;
          venue_id: string;
          game_id: string;
          court_number: number;
          starts_at: string;
          ends_at: string;
          status: 'reserved' | 'released' | 'cancelled';
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          venue_id: string;
          game_id: string;
          court_number: number;
          starts_at: string;
          ends_at: string;
          status?: 'reserved' | 'released' | 'cancelled';
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['game_court_slots']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      join_game: {
        Args: {
          p_game_id: string;
        };
        Returns: Json;
      };
      rating_delta_from_opposition: {
        Args: {
          p_rating: string;
        };
        Returns: number;
      };
      submit_opposition_rating: {
        Args: {
          p_game_id: string;
          p_rating: string;
        };
        Returns: Json;
      };
      send_friend_request: {
        Args: {
          p_user_id: string;
        };
        Returns: Json;
      };
      respond_friend_request: {
        Args: {
          p_friendship_id: string;
          p_status: string;
        };
        Returns: Json;
      };
      set_friendship_removed: {
        Args: {
          p_friend_user_id: string;
          p_removed: boolean;
        };
        Returns: Json;
      };
      send_game_invite: {
        Args: {
          p_game_id: string;
          p_invitee_id: string;
        };
        Returns: Json;
      };
      respond_game_invite: {
        Args: {
          p_invite_id: string;
          p_status: string;
        };
        Returns: Json;
      };
      confirm_mock_payment: {
        Args: {
          p_game_id: string;
          p_amount: number;
        };
        Returns: Json;
      };
      set_game_reminder: {
        Args: {
          p_game_id: string;
          p_enabled: boolean;
          p_minutes_before?: number;
        };
        Returns: Json;
      };
      set_game_check_in: {
        Args: {
          p_game_id: string;
          p_checked_in: boolean;
        };
        Returns: Json;
      };
      record_game_no_show: {
        Args: {
          p_game_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      complete_game: {
        Args: {
          p_game_id: string;
        };
        Returns: Json;
      };
      cancel_game: {
        Args: {
          p_game_id: string;
        };
        Returns: Json;
      };
      save_game_score: {
        Args: {
          p_game_id: string;
          p_score_text: string;
          p_format?: string;
        };
        Returns: Json;
      };
      recalculate_profile_game_totals: {
        Args: {
          p_user_id: string;
        };
        Returns: number;
      };
      recalculate_game_profile_totals: {
        Args: {
          p_game_id: string;
        };
        Returns: number;
      };
      make_game_booking_reference: {
        Args: Record<string, never>;
        Returns: string;
      };
      get_or_create_game_booking: {
        Args: {
          p_game_id: string;
        };
        Returns: Json;
      };
      create_hosted_game: {
        Args: {
          p_venue_id: string;
          p_starts_at: string;
          p_duration_mins: number;
          p_skill: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
          p_player_rating_required: number;
          p_max_players: number;
          p_notes?: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      player_level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
      game_status: 'open' | 'full' | 'completed' | 'cancelled';
      game_player_role: 'host' | 'player';
      payment_status: 'not_required' | 'pending' | 'paid' | 'failed' | 'refunded';
      friend_status: 'pending' | 'accepted' | 'removed' | 'blocked';
      game_invite_status: 'pending' | 'accepted' | 'declined' | 'cancelled';
      payment_record_status: 'created' | 'succeeded' | 'failed' | 'refunded';
      game_booking_status: 'held' | 'confirmed' | 'cancelled';
      court_slot_status: 'reserved' | 'released' | 'cancelled';
    };
    CompositeTypes: Record<string, never>;
  };
};
