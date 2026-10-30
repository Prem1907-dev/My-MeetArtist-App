import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Artist } from '../models/artist';
import { ENTITY_TYPE } from '../shared/entity_type';

@Injectable({
  providedIn: 'root'
})
export class ArtistService {
  private baseURL = environment.apiURL;
  constructor(private http: HttpClient) {}

  getArtistList() {
    return this.http.get<Artist[]>(`${this.baseURL}/artists`);
  }

  createNewArtist(data: Artist) {
    return this.http.post<Artist>(`${this.baseURL}/newartist`, data);
  }

  getArtistById(id: string) {
    return this.http.get<Artist>(`${this.baseURL}/artist/${id}`);
  }

  updatArtistDetails(id: string, body: Artist) {
    return this.http.put<Artist>(`${this.baseURL}/artist/${id}`, body);
  }

  uploadImage(file: any, type: string) {
    const entity = this.getEntityType(type);
    return this.http.post<any>(`${this.baseURL}/image/v1/uploads/${entity}`, file);
  }
  
  deleteArtistAndData(id: string) {
    return this.http.delete<any>(`${this.baseURL}/artist/${id}`)
  }

  getEntityType(type: string) {
    if(type === ENTITY_TYPE.artist) {
      return 1
    }else if(type === ENTITY_TYPE.event) {
      return 2
    }else {
      return 3
    }
  }
}
