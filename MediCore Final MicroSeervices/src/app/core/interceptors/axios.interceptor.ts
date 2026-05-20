import axios from 'axios';
import { AuthService } from '../services/auth.service';

// Registers a global axios request interceptor that mirrors what
// `authInterceptor` (HttpInterceptorFn) does for Angular's HttpClient:
// attaches the Bearer token and a default Content-Type for JSON bodies.
// Called once at app startup from app.config.ts.
export function registerAxiosAuthInterceptor(auth: AuthService): void {
  axios.interceptors.request.use(config => {
    const token = auth.getToken();
    config.headers = config.headers ?? {};

    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    // Don't override Content-Type when the caller is sending FormData —
    // axios needs to set the multipart boundary itself.
    if (!(config.data instanceof FormData) && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  });
}
