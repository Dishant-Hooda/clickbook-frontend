import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { requestWhatsAppOTP, verifyWhatsAppOTP } from "@/lib/api";

const Auth = () => {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const otpRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // 🔐 Check if user is already logged in
  useEffect(() => {
    const token = localStorage.getItem("access");
    const expires = localStorage.getItem("token_expires_at");

    if (token && expires && Date.now() < Number(expires)) {
      const last = localStorage.getItem("redirect_after_login") || "/";
      localStorage.removeItem("redirect_after_login");
      navigate(last, { replace: true });
    }
  }, [navigate]);

  // Focus OTP input
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => otpRef.current?.focus(), 300);
    }
  }, [step]);

  // OTP resend timer
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((s) => s - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // ---------------- SEND OTP ----------------
  const sendOTP = async () => {
    if (!phone || phone.length !== 10) {
      return toast({
        title: "Invalid Number",
        description: "Enter 10 digit mobile number",
        variant: "destructive",
      });
    }

    // 🔒 clear any old tokens before OTP
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("token_expires_at");

    setLoading(true);

    try {
      const res = await requestWhatsAppOTP(phone);

      if (res?.message) {
        toast({
          title: "OTP Sent 📩",
          description: "Check your WhatsApp",
        });

        setStep("otp");
        setResendTimer(60);
      }
    } catch {
      toast({
        title: "Failed",
        description: "Unable to send OTP",
        variant: "destructive",
      });
    }

    setLoading(false);
  };

  // ---------------- VERIFY OTP ----------------
  const verify = async () => {
    if (otp.length < 4) return;

    setLoading(true);

    try {
      const res = await verifyWhatsAppOTP(phone, otp);

      if (res?.access) {
        const now = Date.now();
        const EXPIRE_MINUTES = 600;

        localStorage.setItem("access", res.access);
        localStorage.setItem("refresh", res.refresh);
        localStorage.setItem("phone", phone);

        localStorage.setItem(
          "token_expires_at",
          String(now + EXPIRE_MINUTES * 60 * 1000)
        );

        toast({
          title: "Welcome 🎉",
          description: "Logged in successfully",
        });

        const last = localStorage.getItem("redirect_after_login") || "/";
        navigate(last, { replace: true });
      }
    } catch {
      toast({
        title: "Invalid OTP ❌",
        description: "Try again",
        variant: "destructive",
      });
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <Card className="w-full max-w-md bg-white/10 border-white/20 backdrop-blur-xl shadow-2xl rounded-2xl p-2">
        <CardHeader>
          <CardTitle className="text-center text-4xl font-extrabold drop-shadow">
            ClickBook <span className="text-primary">World</span>
          </CardTitle>

          <p className="text-center mt-1 text-sm">
            Secure WhatsApp OTP Login
          </p>
        </CardHeader>

        <CardContent className="space-y-7 mt-2">
          {/* PHONE STEP */}
          {step === "phone" && (
            <>
              <Label className="text-sm tracking-wide">
                Mobile Number
              </Label>

              <Input
                placeholder="Enter WhatsApp Number"
                value={phone}
                maxLength={10}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, ""))
                }
                className="text-center text-lg font-medium tracking-wide"
              />

              <Button
                className="w-full h-12 text-lg font-semibold transition-all hover:scale-[1.02]"
                onClick={sendOTP}
                disabled={loading}
              >
                {loading ? "Sending..." : "Send OTP"}
              </Button>
            </>
          )}

          {/* OTP STEP */}
          {step === "otp" && (
            <>
              <p className="text-center text-sm">
                OTP sent to <b>+91 {phone}</b>
              </p>

              <Label className="text-sm">Enter OTP</Label>

              <Input
                ref={otpRef}
                placeholder="_ _ _ _"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                maxLength={6}
                className="tracking-[12px] text-center text-xl font-bold"
              />

              <Button
                className="w-full h-12 text-lg font-semibold"
                onClick={verify}
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </Button>

              <div className="text-center text-sm mt-2">
                {resendTimer > 0 ? (
                  <p>
                    Resend OTP in{" "}
                    <span className="text-primary font-semibold">
                      {resendTimer}s
                    </span>
                  </p>
                ) : (
                  <button
                    onClick={sendOTP}
                    className="text-primary font-semibold hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;