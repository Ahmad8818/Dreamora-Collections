import axios from 'axios';

/**
 * Single axios instance for the storefront — every API call goes through
 * this file. Do not create a second axios instance elsewhere.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  withCredentials: true,
});
