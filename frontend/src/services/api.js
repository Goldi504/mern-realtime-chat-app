import axios from "axios";

const rawBaseUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_URI ||
  "http://localhost:5000/api";

// Strip accidental "KEY=" prefixes if present
const cleanBaseUrl = rawBaseUrl.includes("=http")
  ? rawBaseUrl.slice(rawBaseUrl.indexOf("http"))
  : rawBaseUrl;

const api = axios.create({
  baseURL: cleanBaseUrl,
  withCredentials: true,
});

export default api;