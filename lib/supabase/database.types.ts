
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          approval_status: "pending" | "approved" | "rejected";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          approval_status?: "pending" | "approved" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          approval_status?: "pending" | "approved" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      student_applications: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          name_with_initials: string;
          preferred_name: string | null;
          mobile_number: string;
          status: "pending" | "approved" | "rejected";
          submitted_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          rejection_reason: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          name_with_initials: string;
          preferred_name?: string | null;
          mobile_number: string;
          status?: "pending" | "approved" | "rejected";
          submitted_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rejection_reason?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          name_with_initials?: string;
          preferred_name?: string | null;
          mobile_number?: string;
          status?: "pending" | "approved" | "rejected";
          submitted_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rejection_reason?: string | null;
        };
        Relationships: [];
      };

      application_reviews: {
        Row: {
          id: string;
          application_id: string;
          admin_id: string;
          previous_status: string | null;
          new_status: string;
          comments: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          admin_id: string;
          previous_status?: string | null;
          new_status: string;
          comments?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          application_id?: string;
          admin_id?: string;
          previous_status?: string;
          new_status?: string;
          comments?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };

      announcements: {
        Row: {
          id: string;
          title: string;
          slug: string;
          excerpt: string;
          content: string;
          category:
            | "NEWS"
            | "EVENT"
            | "OPPORTUNITY"
            | "MEMBERSHIP"
            | "ANNOUNCEMENT";
          cover_image: string | null;
          status: "draft" | "published";
          published_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          excerpt: string;
          content: string;
          category?:
            | "NEWS"
            | "EVENT"
            | "OPPORTUNITY"
            | "MEMBERSHIP"
            | "ANNOUNCEMENT";
          cover_image?: string | null;
          status?: "draft" | "published";
          published_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          excerpt?: string;
          content?: string;
          category?:
            | "NEWS"
            | "EVENT"
            | "OPPORTUNITY"
            | "MEMBERSHIP"
            | "ANNOUNCEMENT";
          cover_image?: string | null;
          status?: "draft" | "published";
          published_at?: string | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };

    Views: Record<string, never>;

    Functions: {
      is_current_user_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };

    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};


