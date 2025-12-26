// src/hooks/useAutoLogout.ts
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

export const useAutoLogout = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkExpiry = () => {
      const expiresAt = Number(localStorage.getItem("token_expires_at"));
      if (!expiresAt) return;

      if (Date.now() >= expiresAt) {
        toast({
          title: "Session expired",
          description: "Please log in again to continue.",
          variant: "destructive",
        });

        logout(navigate);
      }
    };

    // 🔥 check immediately
    checkExpiry();

    // 🔥 keep checking every second
    const interval = setInterval(checkExpiry, 1000);

    return () => clearInterval(interval);
  }, [navigate]);
};
