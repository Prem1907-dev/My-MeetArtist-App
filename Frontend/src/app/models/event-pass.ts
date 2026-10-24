export type PassStatus = 'pending' | 'approved' | 'rejected';

export interface EventPassRequest {
  id: string;
  event_id: string;
  status: PassStatus;
  pass_number?: string | null;
  downloaded?: boolean | null;
}

export interface EventCardViewModel {
  id: string;
  title: string;
  artist_id: string;
  dataAndTime: string;
  passRequest?: EventPassRequest;
}

export interface ArtistPassRequests {
    id: string,
    event_id?: string,
    event_title: string,
    user_id?: string,
    user_name: string,
    user_profession: string,
    status: string,
    requested_at?: string,
    decided_at?: string
}