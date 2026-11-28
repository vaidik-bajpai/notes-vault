export type UserRole = "admin" | "viewer";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Folder {
  id: string;
  name: string;
  parent_id: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface Note {
  id: string;
  folder_id: string | null;
  title: string;
  content: string;
  original_slide_url: string | null;
  original_file_name: string | null;
  file_size: number | null;
  extraction_status: "pending" | "processing" | "completed" | "failed" | "none";
  content_in_r2?: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}
