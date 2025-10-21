"use client";
import axios from "axios";
import { getCookie } from "cookies-next/client";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4400/api",
});

api.interceptors.request.use((config) => {
  console.log("Intercepter");

  const token = getCookie("auth");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const adminToken = getCookie("admin_auth");
  if (adminToken) {
    config.headers.AdminAuthorization = `Bearer ${adminToken}`;
  }

  return config;
});

export const fetcher = (url) => api.get(url).then((res) => res.data);

export default api;
