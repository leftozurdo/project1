export type Participation = "full" | "photo_name" | "name_only" | "none";
export type Audience = "family" | "selected" | "only_me";
export type MediaKind = "image" | "video" | "audio" | "document" | "note";
export type PostKind = "post" | "memory" | "birthday" | "album";
export type FamilyRole = "admin" | "member";

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
}

export interface Family {
  id: string;
  name: string;
  description: string | null;
  created_by: string | null;
  invite_code: string;
  created_at: string;
}

export interface FamilyMember {
  family_id: string;
  user_id: string;
  role: FamilyRole;
  joined_at: string;
}

export interface FamilyInvite {
  id: string;
  family_id: string;
  code: string;
  /** Token largo y no adivinable que viaja en el enlace de invitación */
  token: string;
  email: string | null;
  label: string | null;
  role: FamilyRole;
  invited_by: string | null;
  created_at: string;
  expires_at: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
}

export type RelationshipRole = "mother" | "father" | "parent" | "partner";

export interface SocialLink {
  label: string;
  url: string;
}

/** Fila de `people_visible`: los campos privados llegan enmascarados (null) salvo para la propia persona. */
export interface Person {
  id: string;
  family_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string | null;
  nickname: string | null;
  gender: "female" | "male" | "other" | null;
  birth_date: string | null;
  death_date: string | null;
  city: string | null;
  country: string | null;
  bio: string | null;
  phone: string | null;
  social_links: SocialLink[];
  avatar_path: string | null;
  /** Ilustración elegida de la biblioteca de RAÍCES (null = sin elegir). */
  avatar_illustration: string | null;
  allow_messages: boolean;
  allow_profile_edits: boolean;
  participation: Participation | null;
  show_avatar: boolean | null;
  show_last_name: boolean | null;
  show_phone: boolean | null;
  show_location: boolean | null;
  show_social: boolean | null;
  photos_audience: Audience | null;
  posts_audience: Audience | null;
  recordings_audience: Audience | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  /** URLs firmadas añadidas en el servidor (no vienen de la base de datos) */
  avatar_url?: string | null;
}

/** Fila completa de `people` (solo para la propia ficha / edición). */
export interface PersonFull extends Omit<Person, "participation" | "show_avatar" | "show_last_name" | "show_phone" | "show_location" | "show_social" | "photos_audience" | "posts_audience" | "recordings_audience"> {
  participation: Participation;
  show_avatar: boolean;
  show_last_name: boolean;
  show_phone: boolean;
  show_location: boolean;
  show_social: boolean;
  photos_audience: Audience;
  posts_audience: Audience;
  recordings_audience: Audience;
  created_by: string | null;
}

export interface Relationship {
  id: string;
  family_id: string;
  kind: "parent" | "partner";
  /** Para `parent`: madre, padre o sin especificar. Para `partner`: pareja. */
  role: RelationshipRole;
  from_person: string;
  to_person: string;
  created_by: string | null;
  created_at: string;
}

export interface PostMedia {
  id: string;
  post_id: string;
  family_id: string;
  storage_path: string;
  illustration_key?: string | null;
  kind: "image" | "video";
  mime: string | null;
  size_bytes: number | null;
  sort: number;
  url?: string | null;
}

export interface Post {
  id: string;
  family_id: string;
  author_user: string;
  author_person: string | null;
  kind: PostKind;
  body: string;
  audience: Audience;
  related_person: string | null;
  created_at: string;
  updated_at: string;
  media?: PostMedia[];
  comments?: CommentItem[];
  reactions?: Reaction[];
  /** Datos añadidos en el servidor */
  author_name?: string;
  author_avatar_url?: string | null;
  selected_person_ids?: string[];
}

export interface CommentItem {
  id: string;
  post_id: string;
  family_id: string;
  author_user: string;
  author_person: string | null;
  body: string;
  parent_id: string | null;
  created_at: string;
  author_name?: string;
  author_avatar_url?: string | null;
}

export interface Reaction {
  post_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
  author_name?: string;
}

export interface Recording {
  id: string;
  family_id: string;
  owner_user: string;
  owner_person: string | null;
  title: string;
  description: string | null;
  chapter: string | null;
  storage_path: string;
  mime: string | null;
  size_bytes: number | null;
  duration_seconds: number;
  recorded_on: string;
  audience: Audience;
  created_at: string;
  updated_at: string;
  audio_url?: string | null;
  photos?: { id: string; storage_path: string; illustration_key?: string | null; url?: string | null }[];
  owner_name?: string;
  owner_avatar_url?: string | null;
  is_mine?: boolean;
  selected_person_ids?: string[];
}

export interface AlbumItem {
  id: string;
  family_id: string;
  owner_user: string;
  owner_person: string | null;
  title: string;
  description: string | null;
  occurred_on: string | null;
  kind: MediaKind;
  storage_path: string | null;
  illustration_key?: string | null;
  mime: string | null;
  size_bytes: number | null;
  audience: Audience;
  created_at: string;
  url?: string | null;
  owner_name?: string;
  is_mine?: boolean;
  selected_person_ids?: string[];
}

export interface Conversation {
  id: string;
  family_id: string;
  kind: "direct" | "group";
  title: string | null;
  created_by: string | null;
  created_at: string;
  participants?: { user_id: string; name: string; avatar_url: string | null; last_read_at: string | null }[];
  last_message?: Message | null;
  unread_count?: number;
  display_title?: string;
  display_avatar_url?: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  family_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_kind: MediaKind | null;
  attachment_mime: string | null;
  attachment_name: string | null;
  created_at: string;
  attachment_url?: string | null;
  sender_name?: string;
  sender_avatar_url?: string | null;
  pending?: boolean;
}

export interface AppNotification {
  id: string;
  user_id: string;
  kind: "reaction" | "comment" | "message" | "post" | "invite" | "system";
  title: string;
  body: string | null;
  link: string | null;
  actor_person: string | null;
  read_at: string | null;
  created_at: string;
}

export interface PrivacyRequest {
  id: string;
  user_id: string;
  family_id: string | null;
  person_id: string | null;
  type: "export" | "delete_account" | "delete_data" | "withdraw_consent";
  message: string | null;
  status: "pending" | "completed" | "rejected";
  created_at: string;
  resolved_at: string | null;
}

export interface FamilyContext {
  user: { id: string; email: string | null };
  family: Family;
  role: FamilyRole;
  me: Person | null;
  people: Person[];
  relationships: Relationship[];
  members: (FamilyMember & { profile?: Profile })[];
}
