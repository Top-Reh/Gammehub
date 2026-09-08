import axios from 'axios';

// VITE_API_URL lets deployments choose the backend without editing components.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const api = axios.create({ baseURL: API_URL });
export const apiUrl = (path) => `${API_URL}${path}`;
