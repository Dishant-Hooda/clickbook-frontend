import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { requestWhatsAppOTP, verifyWhatsAppOTP } from "@/lib/api";


function randomCuteName() {
  const adjectives = [
    "Sunny", "Clever", "Happy", "Magic", "Spark", "Gentle", "Brave",
    "Cosmic", "Dreamy", "Lucky", "Royal", "Swift", "Golden", "Charming"
  ];

  const nouns = [
    "Panda", "Tiger", "Unicorn", "Koala", "Phoenix", "Dancer",
    "Wizard", "Star", "Pixel", "Rider", "Knight", "Angel", "Creator"
  ];

  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(100 + Math.random() * 900);

  return `${adj}${noun}${num}`; // → SparkUnicorn428 ✨
}


const Auth = () => {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const otpRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // If already logged in → return back
  useEffect(() => {
    if (localStorage.getItem("access")) {
      const last = localStorage.getItem("redirect_after_login") || "/";
      localStorage.removeItem("redirect_after_login");
      navigate(last, { replace: true });
    }
  }, []);

  useEffect(() => {
    if (step === "otp") setTimeout(() => otpRef.current?.focus(), 300);
  }, [step]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((s) => s - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // ------------------------------- SEND OTP -------------------------------
  const sendOTP = async () => {
    if (!phone || phone.length !== 10)
      return toast({ title: "Invalid Number", description: "Enter 10 digit mobile number", variant: "destructive" });

    setLoading(true);
    try {
      const res = await requestWhatsAppOTP(phone);
      if (res?.message) {
        toast({ title: "OTP Sent 📩", description: "Check WhatsApp" });
        setStep("otp");
        setResendTimer(60);
      }
    } catch {
      toast({ title: "Failed", description: "Unable to send OTP", variant: "destructive" });
    }
    setLoading(false);
  };

  // ------------------------------ VERIFY OTP ------------------------------
  const verify = async () => {
    if (otp.length < 4) return;

    setLoading(true);
    try {
      const res = await verifyWhatsAppOTP(phone, otp);
      if (res?.access) {
        const now = Date.now();
        const EXPIRE_MINUTES = 600;
        toast({ title: "Welcome 🎉", description: "Logged in successfully. After 10 Hrs you will be logged out automatically!!" });

        localStorage.setItem("access", res.access);
        localStorage.setItem("refresh", res.refresh);
        localStorage.setItem("phone", phone);

        localStorage.setItem(
    "token_expires_at",
    String(now + EXPIRE_MINUTES * 60 * 1000)
  );

        // return user where he came from
        const last = localStorage.getItem("redirect_after_login") || "/";
        navigate(last);
      }
    } catch {
      toast({ title: "Invalid OTP ❌", description: "Try again", variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center  p-5">

      <Card className="w-full max-w-md bg-white/10 border-white/20 backdrop-blur-xl shadow-2xl rounded-2xl p-2">

        <CardHeader>
          <CardTitle className="text-center text-4xl font-extrabold drop-shadow">
            ClickBook <span className="text-primary">World</span>
          </CardTitle>
          <p className="text-center  mt-1 text-sm">
            Secure WhatsApp OTP Login
          </p>
        </CardHeader>

        <CardContent className="space-y-7 mt-2">

          {step === "phone" && (
            <>
              <Label className=" text-sm tracking-wide">Mobile Number</Label>

              <Input
                placeholder="Enter WhatsApp Number"
                value={phone}
                maxLength={10}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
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

          {step === "otp" && (
            <>
              <p className="text-center text-sm">
                OTP sent to <b className="">+91 {phone}</b>
              </p>

              <Label className=" text-sm">Enter OTP</Label>

              <Input
                ref={otpRef}
                placeholder="_ _ _ _"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                maxLength={6}
                className="tracking-[12px] text-center text-xl font-bold"
              />

              <Button className="w-full h-12 text-lg font-semibold" onClick={verify} disabled={loading}>
                {loading ? "Verifying..." : "Verify OTP"}
              </Button>

              <div className="text-center text-sm mt-2">
                {resendTimer > 0 ? (
                  <p className="">
                    Resend OTP in <span className="text-primary font-semibold">{resendTimer}s</span>
                  </p>
                ) : (
                  <button onClick={sendOTP} className="text-primary font-semibold hover:underline">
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
