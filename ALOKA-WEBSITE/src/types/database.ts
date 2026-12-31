export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProductStatus = "draft" | "published";

export interface Product {
  id: string;
  title: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  category: string;
  features: string[] | Json | null;
  main_image_url: string | null;
  gallery_images: string[] | null;
  official_website_url: string | null;
  status: ProductStatus;
  is_featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  role: "admin" | "super_admin";
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      products: {
        Row: Product;
        Insert: {
          id?: string;
          title: string;
          slug: string;
          tagline?: string | null;
          description?: string | null;
          category?: string;
          features?: string[] | Json | null;
          main_image_url?: string | null;
          gallery_images?: string[] | null;
          official_website_url?: string | null;
          status?: ProductStatus;
          is_featured?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          tagline?: string | null;
          description?: string | null;
          category?: string;
          features?: string[] | Json | null;
          main_image_url?: string | null;
          gallery_images?: string[] | null;
          official_website_url?: string | null;
          status?: ProductStatus;
          is_featured?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      admin_profiles: {
        Row: AdminProfile;
        Insert: {
          id: string;
          email: string;
          role?: "admin" | "super_admin";
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          role?: "admin" | "super_admin";
          created_at?: string;
        };
      };
    };
  };
}
