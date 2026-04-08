export type SpatialSpace = 'lobby' | 'seminar' | 'booths' | 'counselling';

export type SpatialBooth = {
  id: number;
  zone_id: number;
  name: string;
  slug: string;
  short_description: string | null;
  join_type: string;
  banner_url?: string | null;
  logo_url?: string | null;
  partner_name?: string | null;
  partner_logo?: string | null;
};

export type SpatialRoom = {
  id: number;
  zone_id: number;
  name: string;
  slug: string;
  short_description: string | null;
  room_type: string;
  join_type: string;
  assigned_team_label: string | null;
};

export type SpatialSession = {
  id: number;
  zone_id: number | null;
  title: string;
  slug: string;
  start_datetime: string;
  end_datetime: string;
  speaker_label: string | null;
  join_type: string;
};

export type SpatialZone = {
  id: number;
  name: string;
  slug: string;
  zone_type: string;
  short_description: string | null;
  long_description: string | null;
  sort_order: number;
  is_featured: number | boolean;
  booths: SpatialBooth[];
  rooms: SpatialRoom[];
  sessions: SpatialSession[];
};

export type SpatialVenuePayload = {
  tenant: {
    name: string;
    slug: string;
    support_email: string | null;
    logo_url?: string | null;
    primary_color: string | null;
    secondary_color: string | null;
    accent_color: string | null;
  };
  event: {
    id: number;
    title: string;
    slug: string;
    short_description?: string | null;
    long_description?: string | null;
    banner_url?: string | null;
    start_datetime: string | null;
    end_datetime: string | null;
    timezone: string | null;
  };
  zones: SpatialZone[];
  sessions: SpatialSession[];
};

export type HotspotKind = 'session' | 'booth' | 'room' | 'zone' | 'nav';

export type HotspotMarketing = {
  bannerUrl: string | null;
  logoUrl: string | null;
  partnerName: string | null;
};

export type HotspotPayload = {
  id: string;
  kind: HotspotKind;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  detailHref?: string;
  live?: { kind: 'session' | 'room' | 'booth'; slug: string };
  marketing?: HotspotMarketing;
};
