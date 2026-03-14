import axios, { AxiosHeaders, InternalAxiosRequestConfig } from "axios";

/* ------------------------------------------------------------------
   🔹 Utils
------------------------------------------------------------------- */

// 🟩 generate random temp username
function randomCuteName() {
  const adjectives = [
    "Sunny","Clever","Happy","Magic","Spark","Gentle","Brave",
    "Cosmic","Dreamy","Lucky","Royal","Swift","Golden","Charming"
  ];
  const nouns = [
    "Panda","Tiger","Unicorn","Koala","Phoenix","Dancer",
    "Wizard","Star","Pixel","Rider","Knight","Angel","Creator"
  ];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(100 + Math.random() * 900);

  return `${adj}${noun}${num}`;
}

/* ------------------------------------------------------------------
   🔹 Axios instance
------------------------------------------------------------------- */

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE?.replace(/\/$/, "") ||
    "https://admin.clickbook.world",
});

/* ------------------------------------------------------------------
   🔹 Request Interceptor
   → Attach Access Token + Phone Number
------------------------------------------------------------------- */

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const access = localStorage.getItem("access");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!config.headers) {
    config.headers = new AxiosHeaders();
  }

  if (access) {
    config.headers.set("Authorization", `Bearer ${access}`);
  }

  if (user?.phoneNumber) {
    config.headers.set("X-Phone", user.phoneNumber);
  }

  return config;
});

/* ------------------------------------------------------------------
   🔄 Token Refresh Logic
------------------------------------------------------------------- */

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

async function refreshAccessToken(): Promise<string> {
  const refresh = localStorage.getItem("refresh");
  if (!refresh) {
    throw new Error("No refresh token");
  }

  const res = await axios.post(
    `${import.meta.env.VITE_API_BASE}/api/token/refresh/`,
    { refresh }
  );

  const newAccess = res.data.access;
  localStorage.setItem("access", newAccess);

  return newAccess;
}

/* ------------------------------------------------------------------
   🔹 Response Interceptor
   → Auto refresh token on 401
------------------------------------------------------------------- */

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newAccess = await refreshAccessToken();
        processQueue(null, newAccess);

        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        logout();
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

/* ------------------------------------------------------------------
   🟢 AUTH HELPERS
------------------------------------------------------------------- */

import { normalizePhone } from "@/utils/phone";

// Send OTP
export async function requestWhatsAppOTP(phoneNumber: string) {

  const normalized = normalizePhone(phoneNumber);

  const tempName = randomCuteName();
  const tempEmail = `${tempName.toLowerCase()}@cb.user`;

  const { data } = await api.post("/api/send-otp/", {
    phone_number: normalized,
  });

  localStorage.setItem(
    "user",
    JSON.stringify({
      phoneNumber: normalized,
      fullName: tempName,
      email: tempEmail,
    })
  );

  return data;
}

// Verify OTP
export async function verifyWhatsAppOTP(phoneNumber: string, otp: string) {

  const normalized = normalizePhone(phoneNumber);

  const { data } = await api.post("/api/verify-otp/", {
    phone_number: normalized,
    otp,
  });

  localStorage.setItem("access", data.access);
  localStorage.setItem("refresh", data.refresh);

  const oldUser = JSON.parse(localStorage.getItem("user") || "{}");

  localStorage.setItem(
    "user",
    JSON.stringify({
      phoneNumber: normalized,
      fullName: data?.user?.fullName || oldUser.fullName,
      email: data?.user?.email || oldUser.email,
    })
  );

  return data;
}
// Logout
export const logout = (navigate?: (path: string) => void) => {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  localStorage.removeItem("phone");
  localStorage.removeItem("user")
  localStorage.removeItem("token_expires_at");

  if (navigate) {
    navigate("/auth");
  } else {
    window.location.href = "/auth";
  }
};
