import { computed, inject, Injectable, signal } from '@angular/core';
import { Artist } from '../models/artist';
import { User } from '../models/user';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseURL = environment.apiURL;
  constructor(private router: Router, private http: HttpClient) {
    if(this.loginType() === '') {
      this.loginType.set(localStorage.getItem("role") || '');
      const entityId = localStorage.getItem(this.loginType());
      if (entityId && entityId !== '') {
        this.currentUserId.set(entityId);
      }
    } 
  }

  currentUserId = signal<string | null>(null);
  loginType = signal('');
  currentEntityDetails = signal<Artist | User | null>(null);

  isLoggedIn = computed(() => this.currentUserId() !== null && this.currentUserId() !== '');

  login(entityId: string, loginType: string) {
    this.loginType.set(loginType);
    this.currentUserId.set(entityId);
    localStorage.setItem(loginType, entityId);
    localStorage.setItem("role", loginType);
  }

  logout() {
    this.currentUserId.set(null);
    localStorage.removeItem(this.loginType());
    localStorage.removeItem("role");
    this.router.navigate(['/login']);
  }

  private activeRequests = signal(0);
  readonly isLoading = computed(() => this.activeRequests() > 0);

  startLoading() {
    this.activeRequests.update(value => value + 1);
  }

  stopLoading() {
    this.activeRequests.update(value => Math.max(0, value - 1));
  }

  postLoginDetails(entity: number, reqBody: {email: string, password: string}) {
    return this.http.post(`${this.baseURL}/login/${entity}`, reqBody)
  }

  sendOrVerifyOTP(entity: number, type: 'send' | 'verify', req: any) {
    const TYPE = type;
    return this.http.post(`${this.baseURL}/forgot-password/${entity}/${TYPE}-otp`, req)
  }
}
