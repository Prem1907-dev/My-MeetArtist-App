import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Events } from '../models/artist';

@Injectable({
  providedIn: 'root'
})
export class EventsService {
  private baseURL = environment.apiURL;
  constructor(private http: HttpClient) { }

  getEventList(artistId: string) {
    return this.http.get<Events[]>(`${this.baseURL}/events/${artistId}`);
  }

  createNewEvent(data: Events, artistId: string) {
    return this.http.post<Events>(`${this.baseURL}/events/${artistId}`, data);
  }

  updatEventDetails(id: string, artistId: string, data: Events) {
    return this.http.put<any>(`${this.baseURL}/event/${artistId}/${id}`, data);
  }

  deleteArtistEvent(id: string, artistId: string) {
    return this.http.delete<any>(`${this.baseURL}/event/${artistId}/${id}`);
  }

  getAllEvents() {
    return this.http.get<Events[]>(`${this.baseURL}/events/all`);
  }
}
