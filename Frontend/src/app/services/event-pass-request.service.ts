import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ArtistPassRequests, EventPassRequest } from '../models/event-pass';

@Injectable({
  providedIn: 'root'
})
export class EventPassRequestService {
  private baseURL = environment.apiURL;
  constructor(private http: HttpClient) {}

  getArtistRequestsForEventPass(artistId: string, status: string) {
    const params = new HttpParams()
    .set('artist_id', artistId)
    .set('status', status);
    return this.http.get<ArtistPassRequests[]>(`${this.baseURL}/artist-requests`, {params});
  }

  decideRequest(
    requestId: string,
    artistId: string,
    decision: 'approved' | 'rejected'
  ) {
    const params = new HttpParams().set('decision', decision);

    return this.http.put(
      `${this.baseURL}/${requestId}/decision`,
      { artist_id: artistId },
      { params }
    );
  }

  getMyRequests(userId: string){
    const params = new HttpParams().set('user_id', userId);
    return this.http.get<EventPassRequest[]>(
      `${this.baseURL}/my-requests`,
      { params }
    );
  }

  requestPass(userId: string, eventId: string) {
    return this.http.post(
      `${this.baseURL}/request`,
      { user_id: userId, event_id: eventId }
    );
  }

  downloadPass(requestId: string, userId: string) {
    const params = new HttpParams().set('user_id', userId);
    return this.http.get(
      `${this.baseURL}/${requestId}/download`,
      {
        params,
        responseType: 'blob'
      }
    );
  }

}
