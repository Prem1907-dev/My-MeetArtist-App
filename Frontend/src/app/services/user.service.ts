import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private baseURL = environment.apiURL;
  constructor(private http: HttpClient) {}

  getUserList() {
    return this.http.get<User[]>(`${this.baseURL}/users`);
  }

  createNewUser(data: User) {
    return this.http.post<User>(`${this.baseURL}/newuser`, data);
  }

  getUserById(id: string) {
    return this.http.get<User>(`${this.baseURL}/user/${id}`);
  }

  updateUserDetails(id: string, body: User) {
    return this.http.put<User>(`${this.baseURL}/user/${id}`, body);
  }

  deleteUser(id: string) {
    return this.http.delete(`${this.baseURL}/user/${id}`);
  }

  getAllArtistsList() {
    return this.http.get(`${this.baseURL}/all-artists`);
  }
}
