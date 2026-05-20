import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CurrentUser,
  ForgotPasswordRequest,
  JwtPayload,
  LoginRequest,
  RegisterRequest,
  Role,
  TokenResponse
} from './auth.models';

const ACCESS_KEY = 'medicore_access_token';
const REFRESH_KEY = 'medicore_refresh_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private readonly _user = signal<CurrentUser | null>(this.loadFromStorage());
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly role = computed(() => this._user()?.role ?? null);

  login(payload: LoginRequest): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.base}/Auth/login`, payload)
      .pipe(tap(res => this.applyTokens(res)));
  }

  refresh(refreshToken: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.base}/Auth/refresh-token`, { accessToken: '', refreshToken })
      .pipe(tap(res => this.applyTokens(res)));
  }

  register(payload: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.base}/User/register`, payload);
  }

  forgotPassword(payload: ForgotPasswordRequest): Observable<unknown> {
    return this.http.post(`${this.base}/User/forgotpassword`, payload, { responseType: 'text' as const });
  }

  logout(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    this._user.set(null);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  hasRole(roles: Role | Role[]): boolean {
    const current = this._user()?.role;
    if (!current) return false;
    const list = Array.isArray(roles) ? roles : [roles];
    return list.includes(current);
  }

  private applyTokens(res: TokenResponse): void {
    localStorage.setItem(ACCESS_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    this._user.set(this.parseUser(res.accessToken));
  }

  private loadFromStorage(): CurrentUser | null {
    const token = localStorage.getItem(ACCESS_KEY);
    if (!token) return null;
    return this.parseUser(token);
  }

  private parseUser(token: string): CurrentUser | null {
    const payload = decodeJwt(token);
    if (!payload) return null;

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return null;
    }

    const NAMEID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
    const EMAIL  = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';
    const ROLE   = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

    const id =
      payload[NAMEID] ??
      payload['nameid'] ??
      payload['sub'] ??
      payload['userId'];

    const name =
      (payload['unique_name'] as string | undefined) ??
      (payload['name'] as string | undefined) ??
      (payload[EMAIL] as string | undefined) ??
      '';

    const email =
      (payload[EMAIL] as string | undefined) ??
      (payload['email'] as string | undefined) ??
      '';

    const rawRole = payload[ROLE] ?? payload['role'];
    const role = (Array.isArray(rawRole) ? rawRole[0] : rawRole) as Role;

    if (!id || !role) {
      console.warn('[Auth] Could not extract user from token. Payload:', payload);
      return null;
    }

    return {
      userId: Number(id),
      name,
      email,
      role
    };
  }
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded.padEnd(padded.length + ((4 - (padded.length % 4)) % 4), '='));
    return JSON.parse(decodeURIComponent(escape(json))) as JwtPayload;
  } catch {
    return null;
  }
}
