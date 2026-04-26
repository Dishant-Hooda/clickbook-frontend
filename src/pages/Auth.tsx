import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { requestWhatsAppOTP, verifyWhatsAppOTP } from "@/lib/api";

const CountrySelector = ({ onInfoClick }: { onInfoClick: () => void }) => (
  <div
    className="flex items-center gap-2 px-3 h-10 rounded-md border border-input bg-muted cursor-pointer select-none shrink-0"
    onClick={onInfoClick}
    title="Currently available in India only"
  >
    <span className="text-lg">🇮🇳</span>
    <span className="text-sm font-medium text-foreground">+91</span>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-muted-foreground"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  </div>
);

const OTPInput = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) => {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setTimeout(() => inputsRef.current[0]?.focus(), 300);
  }, []);

  const handleChange = (i: number, char: string) => {
    if (!/^\d*$/.test(char)) return;
    const digits = value.split("");
    digits[i] = char.slice(-1);
    const next = digits.join("").slice(0, 6);
    onChange(next);
    if (char && i < 5) inputsRef.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (value[i]) {
        const digits = value.split("");
        digits[i] = "";
        onChange(digits.join(""));
      } else if (i > 0) {
        inputsRef.current[i - 1]?.focus();
        const digits = value.split("");
        digits[i - 1] = "";
        onChange(digits.join(""));
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      inputsRef.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < 5) {
      inputsRef.current[i + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, 5);
    setTimeout(() => inputsRef.current[focusIdx]?.focus(), 0);
    e.preventDefault();
  };

  return (
    <div className="flex gap-2 justify-center">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => (inputsRef.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className={`
            w-11 h-14 text-center text-xl font-bold rounded-xl border-2 outline-none
            transition-all duration-150 bg-white text-[#1a1a2e]
            ${
              value[i]
                ? "border-[#3DAB5D] shadow-[0_0_0_3px_#3DAB5D22]"
                : "border-gray-200 hover:border-gray-300"
            }
            focus:border-[#3DAB5D] focus:shadow-[0_0_0_3px_#3DAB5D33]
            caret-[#3DAB5D]
          `}
        />
      ))}
    </div>
  );
};

const Auth = () => {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [showIndiaNote, setShowIndiaNote] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem("access");
    const expires = localStorage.getItem("token_expires_at");
    if (token && expires && Date.now() < Number(expires)) {
      const last = localStorage.getItem("redirect_after_login") || "/";
      localStorage.removeItem("redirect_after_login");
      navigate(last, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((s) => s - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  useEffect(() => {
    if (showIndiaNote) {
      const t = setTimeout(() => setShowIndiaNote(false), 4000);
      return () => clearTimeout(t);
    }
  }, [showIndiaNote]);

  const sendOTP = async () => {
    if (!phone || phone.length !== 10) {
      return toast({
        title: "Invalid Number",
        description: "Enter 10 digit mobile number",
        variant: "destructive",
      });
    }
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("token_expires_at");
    setLoading(true);
    try {
      const res = await requestWhatsAppOTP(phone);
      if (res?.message) {
        toast({ title: "OTP Sent 📩", description: "Check your WhatsApp" });
        setStep("otp");
        setOtp("");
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

  const verify = async () => {
    if (otp.length < 6) return;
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
        toast({ title: "Welcome 🎉", description: "Logged in successfully" });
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
          <p className="text-center mt-1 text-sm">Secure WhatsApp OTP Login</p>
        </CardHeader>

        <CardContent className="space-y-7 mt-2">
          {step === "phone" && (
            <>
              <div className="space-y-2">
                <Label className="text-sm tracking-wide">Mobile Number</Label>
                <div className="flex gap-2 items-center">
                  <CountrySelector onInfoClick={() => setShowIndiaNote(true)} />
                  <Input
                    placeholder="WhatsApp number"
                    value={phone}
                    maxLength={10}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, ""))
                    }
                    className="text-center text-lg font-medium tracking-wide"
                  />
                </div>

                <div
                  className={`flex items-center gap-2 text-xs rounded-lg px-3 py-2 bg-orange-50 border border-orange-200 text-orange-700 transition-all duration-300 ${
                    showIndiaNote
                      ? "opacity-100 max-h-10"
                      : "opacity-0 max-h-0 overflow-hidden py-0 border-0"
                  }`}
                >
                  <span>🇮🇳</span>
                  <span>
                    ClickBook is currently operational in{" "}
                    <strong>India only</strong>. More countries coming soon!
                  </span>
                </div>
              </div>

              <Button
                className="w-full h-12 text-lg font-semibold bg-[#3DAB5D] hover:bg-[#2d9150] text-white transition-all hover:scale-[1.02]"
                onClick={sendOTP}
                disabled={loading}
              >
                {loading ? "Sending..." : "Send OTP"}
              </Button>
            </>
          )}

          {step === "otp" && (
            <>
              <p className="text-center text-sm text-gray-500">
                OTP sent to{" "}
                <span className="font-semibold text-[#1a1a2e]">
                  +91 {phone}
                </span>{" "}
                via WhatsApp
              </p>

              <div className="space-y-3">
                <Label className="text-sm text-gray-600 block text-center">
                  Enter 6-digit OTP
                </Label>
                <OTPInput value={otp} onChange={setOtp} />
              </div>

              <Button
                className="w-full h-12 text-lg font-semibold bg-[#3DAB5D] hover:bg-[#2d9150] text-white transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                onClick={verify}
                disabled={loading || otp.length < 6}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </Button>

              <div className="text-center text-sm">
                {resendTimer > 0 ? (
                  <p className="text-gray-500">
                    Resend OTP in{" "}
                    <span className="text-[#3DAB5D] font-semibold">
                      {resendTimer}s
                    </span>
                  </p>
                ) : (
                  <button
                    onClick={sendOTP}
                    className="text-[#3DAB5D] font-semibold hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              <div className="text-center">
                <button
                  onClick={() => { setStep("phone"); setOtp(""); }}
                  className="text-xs text-gray-400 hover:text-gray-600 hover:underline"
                >
                  ← Change number
                </button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;