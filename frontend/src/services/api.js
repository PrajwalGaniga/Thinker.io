import axios from 'axios';

// Create Axios instance with centralized baseURL
const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds to account for Render cold starts
});

// Add a request interceptor to inject the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add a response interceptor for global error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If we have a response from the server (but it's an error code)
    if (error.response) {
      const status = error.response.status;
      let errorMessage = error.response.data?.detail || "An error occurred";

      if (status === 401) {
        // Clear token and redirect to login if session expires
        localStorage.removeItem('token');
        errorMessage = "Your session has expired. Please log in again.";
        
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
      } else if (status === 403) {
        errorMessage = "You don't have permission to perform this action.";
      } else if (status === 404) {
        errorMessage = "The requested resource was not found.";
      } else if (status >= 500) {
        errorMessage = "Something went wrong on the server. Please try again later.";
      }

      // Inject the user-friendly message back into the error object
      if (!error.response.data) error.response.data = {};
      error.response.data.detail = errorMessage;
      
    } else if (error.request) {
      // The request was made but no response was received (Network error / Timeout / Cold start)
      const isTimeout = error.code === 'ECONNABORTED';
      const errorMessage = isTimeout 
        ? "Request timed out. The server might be waking up, please try again." 
        : "Unable to connect to Thinker.io server. Please check your internet connection.";
        
      error.response = { data: { detail: errorMessage } };
    } else {
      // Something happened in setting up the request that triggered an Error
      error.response = { data: { detail: "An unexpected error occurred." } };
    }

    return Promise.reject(error);
  }
);

export default api;
