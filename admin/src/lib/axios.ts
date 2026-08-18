import axios from 'axios';

/**
 * Single axios instance for the admin app — every API call goes through
 * this file. Do not create a second axios instance elsewhere; add
 * interceptors (auth token attach, 401 handling) here as auth is built
 * in Phase 3/5.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  withCredentials: true,
});
