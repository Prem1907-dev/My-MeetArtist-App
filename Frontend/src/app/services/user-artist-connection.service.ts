import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { User } from '../models/user';
import { Events } from '../models/artist';

@Injectable({
  providedIn: 'root'
})
export class UserArtistConnectionService {
  private baseURL = environment.apiURL;
  constructor(private http: HttpClient) {}

  getMyConnectedArtists(userId: any) {
    return this.http.get(`${this.baseURL}/connections/my-artists/${userId}`);
  }

  makeConnectionToArtists(user: User, ids: any[]) {
    const payload = {
      "artist_ids": ids,
      "user_id": user._id
    }
    return this.http.put(`${this.baseURL}/artists/connection`, payload);
  }

  getEventsFromSelectedArtists(current_user_id: any) {
    return this.http.get<Events[]>(`${this.baseURL}/events/feed/${current_user_id}`)
  }

  getArtistContactDetails(event_id: any, user: User) {
    const user_id = user._id;
    return this.http.post<{message: string}>(`${this.baseURL}/events/${event_id}/contact-details/${user_id}`, null)
  }
}
