import { api } from "@/lib/api";
import type {
  AdminStatistics,
  Amenity,
  ContactMessage,
  District,
  Notification,
  Paginated,
  PlatformSettings,
  PropertyDetail,
  PropertyListItem,
  PropertyPayload,
  PropertyStatus,
  PropertyType,
  Realtor,
  RealtorStatistics,
  RequestStatus,
  Review,
  Role,
  SiteInfo,
  User,
  ViewingRequest,
} from "@/types";

type Params = Record<string, string | number | boolean | undefined | null>;

function clean(params?: Params): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") out[k] = v;
  });
  return out;
}

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);
const paged = <T,>(p: Promise<{ data: Paginated<T> }>) => p.then((r) => r.data);

export interface SessionPayload {
  user: User;
  csrf_token: string | null;
}

// ------------------------------------------------------------------ авторизация
export const authService = {
  me: () => data<{ user: User | null; csrf_token: string | null }>(api.get("/auth/me")),
  login: (body: { email: string; password: string }) => data<SessionPayload>(api.post("/auth/login", body)),
  register: (body: { name: string; email: string; phone?: string; password: string }) => data<SessionPayload>(api.post("/auth/register", body)),
  logout: () => api.post("/auth/logout"),
};

// ------------------------------------------------------------------ профиль
export interface RealtorProfileInput {
  position?: string;
  bio?: string | null;
  experience_years?: number;
  specialization?: string | null;
  languages?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  is_public?: boolean;
}

export const profileService = {
  get: () => data<{ user: User; realtor_profile?: Realtor | null }>(api.get("/profile")),
  update: (body: { name: string; email: string; phone?: string | null; avatar_url?: string | null; realtor_profile?: RealtorProfileInput }) =>
    data<{ user: User; realtor_profile?: Realtor | null }>(api.put("/profile", body)),
  changePassword: (body: { current_password: string; new_password: string }) => api.put("/profile/password", body),
  history: () => data<PropertyListItem[]>(api.get("/profile/history")),
  clearHistory: () => api.delete("/profile/history"),
};

// ------------------------------------------------------------------ недвижимость
export const propertyService = {
  list: (params?: Params) => paged<PropertyListItem>(api.get("/properties", { params: clean(params) })),
  map: (params?: Params) => data<PropertyListItem[]>(api.get("/properties/map", { params: clean(params) })),
  byIds: (ids: number[]) => data<PropertyListItem[]>(api.get("/properties/by-ids", { params: { ids: ids.join(",") } })),
  get: (id: number) => data<PropertyDetail>(api.get(`/properties/${id}`)),
  similar: (id: number) => data<PropertyListItem[]>(api.get(`/properties/${id}/similar`)),
  create: (body: PropertyPayload) => data<PropertyDetail>(api.post("/properties", body)),
  update: (id: number, body: Partial<PropertyPayload>) => data<PropertyDetail>(api.put(`/properties/${id}`, body)),
  setStatus: (id: number, status: PropertyStatus) => data<PropertyDetail>(api.patch(`/properties/${id}/status`, { status })),
  remove: (id: number) => api.delete(`/properties/${id}`),
};

// ------------------------------------------------------------------ избранное
export const favoriteService = {
  list: () => data<PropertyListItem[]>(api.get("/favorites")),
  ids: () => data<number[]>(api.get("/favorites/ids")),
  add: (id: number) => data<{ ids: number[] }>(api.post(`/favorites/${id}`)),
  remove: (id: number) => data<{ ids: number[] }>(api.delete(`/favorites/${id}`)),
  sync: (ids: number[]) => data<number[]>(api.post("/favorites/sync", { ids })),
};

// ------------------------------------------------------------------ заявки
export interface ViewingRequestInput {
  property_id: number;
  client_name: string;
  client_phone: string;
  client_email: string;
  preferred_date: string;
  preferred_time: string;
  comment?: string;
}

export const requestService = {
  list: (params?: Params) => paged<ViewingRequest>(api.get("/viewing-requests", { params: clean(params) })),
  get: (id: number) => data<ViewingRequest>(api.get(`/viewing-requests/${id}`)),
  create: (body: ViewingRequestInput) => data<ViewingRequest>(api.post("/viewing-requests", body)),
  setStatus: (id: number, body: { status: RequestStatus; scheduled_date?: string; scheduled_time?: string; realtor_comment?: string | null }) =>
    data<ViewingRequest>(api.patch(`/viewing-requests/${id}/status`, body)),
  cancel: (id: number) => data<ViewingRequest>(api.patch(`/viewing-requests/${id}/cancel`)),
};

// ------------------------------------------------------------------ риелторы
export const realtorService = {
  list: (q?: string) => data<Realtor[]>(api.get("/realtors", { params: clean({ q }) })),
  get: (id: number) => data<{ realtor: Realtor; properties: PropertyListItem[]; reviews: Review[] }>(api.get(`/realtors/${id}`)),
  myProperties: (params?: Params) => paged<PropertyListItem>(api.get("/realtor/properties", { params: clean(params) })),
  statistics: () => data<RealtorStatistics>(api.get("/realtor/statistics")),
};

// ------------------------------------------------------------------ справочники
export const lookupService = {
  districts: () => data<District[]>(api.get("/districts")),
  propertyTypes: () => data<PropertyType[]>(api.get("/property-types")),
  amenities: () => data<Amenity[]>(api.get("/amenities")),
  site: () => data<SiteInfo>(api.get("/site")),
  reviews: () => data<Review[]>(api.get("/reviews")),
};

export const reviewService = {
  create: (body: { realtor_id: number; rating: number; text: string }) => api.post("/reviews", body),
};

export const uploadService = {
  images: (files: File[], onProgress?: (percent: number) => void) => {
    const form = new FormData();
    files.forEach((f) => form.append("files[]", f));
    return data<{ url: string }[]>(
      api.post("/uploads", form, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      }),
    );
  },
  avatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return data<{ url: string }>(api.post("/uploads/avatar", form));
  },
};

export const notificationService = {
  list: () => api.get<{ data: Notification[]; meta: { unread: number } }>("/notifications").then((r) => r.data),
  read: (id: number) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.patch("/notifications/read-all"),
};

export const contactService = {
  send: (body: { name: string; email: string; phone?: string; subject?: string; message: string; website?: string }) => api.post("/contact", body),
};

// ------------------------------------------------------------------ администрирование
export interface LookupInput {
  name?: string;
  slug?: string;
  description?: string | null;
  image_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
  icon?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export const adminService = {
  statistics: () => data<AdminStatistics>(api.get("/admin/statistics")),
  users: (params?: Params) => paged<User>(api.get("/admin/users", { params: clean(params) })),
  setUserStatus: (id: number, status: "active" | "blocked") => data<User>(api.patch(`/admin/users/${id}/status`, { status })),
  setUserRole: (id: number, role: Role) => data<User>(api.patch(`/admin/users/${id}/role`, { role })),
  realtors: () => data<Realtor[]>(api.get("/admin/realtors")),
  updateRealtor: (id: number, body: { position?: string; deals_count?: number; is_public?: boolean }) => data<Realtor>(api.patch(`/admin/realtors/${id}`, body)),
  properties: (params?: Params) => paged<PropertyListItem>(api.get("/admin/properties", { params: clean(params) })),
  moderate: (id: number, action: "approve" | "reject", comment?: string) => data<PropertyDetail>(api.patch(`/admin/properties/${id}/moderation`, { action, comment })),
  feature: (id: number, is_featured: boolean) => data<PropertyDetail>(api.patch(`/admin/properties/${id}/feature`, { is_featured })),
  propertyTypes: () => data<PropertyType[]>(api.get("/admin/property-types")),
  createPropertyType: (body: LookupInput) => data<PropertyType>(api.post("/admin/property-types", body)),
  updatePropertyType: (id: number, body: LookupInput) => data<PropertyType>(api.put(`/admin/property-types/${id}`, body)),
  deletePropertyType: (id: number) => api.delete(`/admin/property-types/${id}`),
  districts: () => data<District[]>(api.get("/admin/districts")),
  createDistrict: (body: LookupInput) => data<District>(api.post("/admin/districts", body)),
  updateDistrict: (id: number, body: LookupInput) => data<District>(api.put(`/admin/districts/${id}`, body)),
  deleteDistrict: (id: number) => api.delete(`/admin/districts/${id}`),
  settings: () => data<PlatformSettings>(api.get("/admin/settings")),
  updateSettings: (body: PlatformSettings) => data<PlatformSettings>(api.put("/admin/settings", body)),
  messages: (status?: string) => data<ContactMessage[]>(api.get("/admin/messages", { params: clean({ status }) })),
  setMessageStatus: (id: number, status: "new" | "processed") => api.patch(`/admin/messages/${id}`, { status }),
  reviews: (status?: string) => data<Review[]>(api.get("/admin/reviews", { params: clean({ status }) })),
  publishReview: (id: number, is_published: boolean) => api.patch(`/admin/reviews/${id}`, { is_published }),
  deleteReview: (id: number) => api.delete(`/admin/reviews/${id}`),
};
