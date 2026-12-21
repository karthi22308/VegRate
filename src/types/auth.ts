export interface AuthUser {
  user_id: number;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  profile_image_url: string | null;
  roles: string[];
}
