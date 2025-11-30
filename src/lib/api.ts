import axios, { AxiosHeaders, InternalAxiosRequestConfig } from "axios";

export const api = axios.create({
  baseURL: "https://admin.clickbook.world", // Django backend
});

// Interceptor: attach access token (future-proof)
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const access = localStorage.getItem("access");
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (access) {
    if (!config.headers) {
      config.headers = new AxiosHeaders();
    }

    if (config.headers instanceof AxiosHeaders) {
      config.headers.set("Authorization", `Bearer ${access}`);
    } else {
      (config.headers as Record<string, string>)["Authorization"] = `Bearer ${access}`;
    }
  }
  if (user?.phoneNumber) {
    config.headers.set("X-Phone", user.phoneNumber); // 🔥 this makes DRF auth work
  }
  return config;
});

// Send OTP to WhatsApp
export async function requestWhatsAppOTP(fullName: string, email: string, phoneNumber: string) {
  const { data } = await api.post("/api/send-otp/", {
    full_name: fullName,
    email,
    phone_number: phoneNumber,
  });
  return data;
}

// Verify OTP
export async function verifyWhatsAppOTP(phoneNumber: string, otp: string) {
  const { data } = await api.post("/api/verify-otp/", {
    phone_number: phoneNumber,
    otp,
  });

  // Save JWT + user data properly
  localStorage.setItem("access", data.access);
  localStorage.setItem("refresh", data.refresh);
  localStorage.setItem("user", JSON.stringify(data.user));

  return data;
}


// Logout helper
export function logout() {
  localStorage.removeItem("user");
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
}
