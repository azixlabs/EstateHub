export type Role = "admin" | "realtor" | "user";
export type DealType = "sale" | "rent";
export type Currency = "KGS" | "USD";
export type PropertyStatus = "draft" | "moderation" | "published" | "reserved" | "sold" | "rented" | "rejected" | "archived";
export type Renovation = "none" | "rough" | "cosmetic" | "euro" | "designer";
export type BuildingType = "monolith" | "brick" | "panel" | "block" | "wood" | "other";
export type RequestStatus = "new" | "in_review" | "confirmed" | "rejected" | "completed" | "cancelled";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: Role;
  role_name: string | null;
  status: "active" | "blocked";
  last_login_at: string | null;
  created_at: string;
  properties_count?: number;
  requests_count?: number;
}

export interface Realtor {
  id: number;
  name: string;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  telegram: string | null;
  position: string;
  bio: string | null;
  experience_years: number;
  specialization: string | null;
  languages: string | null;
  deals_count: number;
  active_properties: number;
  rating: number | null;
  reviews_count: number;
  is_public: boolean;
  status: string;
  created_at: string;
}

export interface Ref {
  id: number;
  name: string;
  slug: string;
}

export interface PropertyListItem {
  id: number;
  title: string;
  deal_type: DealType;
  price: number;
  currency: Currency;
  price_kgs: number;
  price_usd: number;
  address: string;
  latitude: number | null;
  longitude: number | null;
  area_total: number;
  area_living: number | null;
  rooms: number | null;
  floor: number | null;
  floors_total: number | null;
  year_built: number | null;
  renovation: Renovation;
  furnished: boolean;
  status: PropertyStatus;
  is_featured: boolean;
  views_count: number;
  cover_url: string | null;
  images_count: number;
  type: Ref;
  district: Ref;
  realtor_id: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  is_favorite?: boolean;
  realtor_name?: string;
  requests_count?: number;
  favorites_count?: number;
  moderation_comment?: string | null;
  last_viewed_at?: string;
}

export interface PropertyImage {
  id: number;
  url: string;
  is_cover: boolean;
  sort_order: number;
}

export interface Amenity {
  id: number;
  slug: string;
  name: string;
  icon: string;
}

export interface PropertyDetail extends PropertyListItem {
  description: string;
  building_type: BuildingType | null;
  moderation_comment: string | null;
  images: PropertyImage[];
  amenities: Amenity[];
  realtor: Realtor | null;
  favorites_count: number;
  is_bookable: boolean;
  can_manage: boolean;
}

export interface District {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  latitude: number | null;
  longitude: number | null;
  sort_order: number;
  is_active: boolean;
  properties_count: number;
  total_properties: number;
}

export interface PropertyType {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  properties_count: number;
  total_properties: number;
}

export interface ViewingRequest {
  id: number;
  status: RequestStatus;
  status_label: string;
  client_name: string;
  client_phone: string;
  client_email: string;
  preferred_date: string;
  preferred_time: string;
  scheduled_at: string | null;
  comment: string | null;
  realtor_comment: string | null;
  created_at: string;
  updated_at: string;
  user_id: number;
  property: {
    id: number;
    title: string;
    address: string;
    status: PropertyStatus;
    deal_type: DealType;
    price: number;
    currency: Currency;
    cover_url: string | null;
  };
  realtor: { id: number; name: string; phone: string | null; email: string; avatar_url: string | null };
}

export interface Review {
  id: number;
  author_name: string;
  author_role: string | null;
  rating: number;
  text: string;
  is_demo: boolean;
  is_published: boolean;
  created_at: string;
  realtor: { id: number; name: string; avatar_url: string | null } | null;
}

export interface Notification {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface PageMeta {
  total: number;
  page: number;
  per_page: number;
  last_page: number;
  usd_rate?: number;
  unread?: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface SiteInfo {
  usd_rate: number;
  phone: string | null;
  email: string | null;
  address: string | null;
  working_hours: string | null;
  summary: { active_properties: number; closed_deals: number; realtors: number; total_deals: number; districts: number };
}

export interface DailyActivity {
  date: string;
  views: number;
  requests: number;
}

export interface RealtorStatistics {
  totals: Record<string, number>;
  activity: DailyActivity[];
  status_breakdown: { status: PropertyStatus; count: number }[];
  top_properties: { id: number; title: string; views: number; requests: number; favorites: number }[];
  latest_requests: ViewingRequest[];
  upcoming: ViewingRequest[];
}

export interface AdminStatistics {
  totals: Record<string, number>;
  registrations: { month: string; visitors: number; realtors: number; total: number }[];
  categories: { name: string; slug: string; properties: number; views: number }[];
  districts: { name: string; slug: string; properties: number; views: number; requests: number }[];
  request_statuses: { status: RequestStatus; count: number }[];
  property_statuses: { status: PropertyStatus; count: number }[];
  deal_split: { deal_type: DealType; count: number }[];
  activity: DailyActivity[];
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: "new" | "processed";
  created_at: string;
}

export interface PlatformSettings {
  usd_rate: number;
  site_phone: string;
  site_email: string;
  site_address: string;
  working_hours: string;
  moderation_required: boolean;
}

export interface PropertyPayload {
  title: string;
  description: string;
  property_type_id: number;
  district_id: number;
  deal_type: DealType;
  price: number;
  currency: Currency;
  address: string;
  latitude: number | null;
  longitude: number | null;
  area_total: number;
  area_living: number | null;
  rooms: number | null;
  floor: number | null;
  floors_total: number | null;
  building_type: BuildingType | null;
  year_built: number | null;
  renovation: Renovation;
  furnished: boolean;
  amenity_ids: number[];
  images: { url: string; is_cover: boolean }[];
  status?: PropertyStatus;
}
