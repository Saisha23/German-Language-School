export type ReviewStatus = 'published' | 'hidden'
export type UserRole = 'admin' | 'user'

export type ReviewRow = {
  id: string
  user_id: string
  name: string
  rating: number
  text: string
  status: ReviewStatus
  created_at: string
  updated_at: string
}

export type ProfileRow = {
  user_id: string
  email: string
  role: UserRole
  created_at: string
  updated_at: string
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: Pick<ProfileRow, 'user_id' | 'email'>
        Update: Record<string, never>
        Relationships: []
      }
      reviews: {
        Row: ReviewRow
        Insert: Pick<ReviewRow, 'name' | 'rating' | 'text'> & Partial<Pick<ReviewRow, 'id' | 'user_id' | 'status' | 'created_at' | 'updated_at'>>
        Update: Partial<Pick<ReviewRow, 'name' | 'rating' | 'text' | 'status'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
