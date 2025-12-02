import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { requestWhatsAppOTP, verifyWhatsAppOTP } from "@/lib/api";

const Auth = () => {
  const [step, setStep] = useState<"register" | "login" | "verify">("register");
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    otp: "",
  });
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const otpInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect if already logged in
  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) navigate("/");
  }, [navigate]);

  // ⏱️ Countdown for resend OTP
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Focus OTP input when verify screen opens
  useEffect(() => {
    if (step === "verify") {
      setTimeout(() => otpInputRef.current?.focus(), 300);
    }
  }, [step]);

  const handleSendOTP = async (isSignup: boolean, e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestWhatsAppOTP(
        formData.fullName,
        formData.email,
        formData.phoneNumber
      );
      if (res.message) {
        toast({
          title: "OTP Sent",
          description: "Please check your WhatsApp for the OTP.",
        });
        setStep("verify");
        setResendTimer(120); // 2 min timer
      } else {
        toast({
          title: "Error sending OTP",
          description: res.error || "Something went wrong.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error sending OTP",
        description: err.response?.data?.error || "Something went wrong.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await verifyWhatsAppOTP(formData.phoneNumber, formData.otp);
      if (res.message) {
        toast({
          title: "Success",
          description: "Account verified successfully!",
        });

        localStorage.setItem(
          "user",
          JSON.stringify({
            fullName: formData.fullName,
            email: formData.email,
            phoneNumber: formData.phoneNumber,
          })
        );

        navigate("/");
      } else {
        toast({
          title: "Verification Failed",
          description: res.error || "Invalid or expired OTP.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Verification Failed",
        description: err.response?.data?.error || "Invalid or expired OTP.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;

    try {
      const res = await requestWhatsAppOTP(
        formData.fullName,
        formData.email,
        formData.phoneNumber
      );
      if (res.message) {
        toast({
          title: "OTP Resent",
          description: "Check your WhatsApp again.",
        });
        setResendTimer(120); // reset timer
      }
    } catch {
      toast({
        title: "Error",
        description: "Unable to resend OTP. Try again later.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ClickBook
          </h1>
          <p className="text-muted-foreground mt-2">
            Create beautiful photo albums in seconds
          </p>
        </div>

        {/* Auth Card */}
        <Card className="shadow-xl border-0 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-center">
              {step === "verify" ? "Verify OTP" : "Welcome to ClickBook"}
            </CardTitle>
            <CardDescription className="text-center">
              {step === "verify"
                ? "Enter the OTP sent to your WhatsApp"
                : "Sign in or create an account"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {step === "verify" ? (
              // ✅ OTP Verification Step
              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <p className="text-center text-muted-foreground text-sm mb-2">
                  OTP sent to{" "}
                  <span className="font-medium text-foreground">
                    +91 {formData.phoneNumber}
                  </span>
                </p>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setStep("login")}
                    className="text-sm text-emerald-600 hover:underline"
                  >
                    Edit Number
                  </button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="otp">Enter OTP</Label>
                  <Input
                    ref={otpInputRef}
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    placeholder="5-digit OTP"
                    maxLength={5}
                    value={formData.otp}
                    onChange={(e) =>
                      setFormData({ ...formData, otp: e.target.value })
                    }
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  variant="gradient"
                  disabled={loading}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </Button>

                <div className="text-center mt-3 text-sm">
                  {resendTimer > 0 ? (
                    <p className="text-muted-foreground">
                      Resend available in{" "}
                      <span className="text-foreground font-medium">
                        {resendTimer}s
                      </span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOTP}
                      className="text-emerald-600 hover:underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </form>
            ) : (
              // ✅ Tabs for Signup / Login
              <Tabs
                value={step}
                onValueChange={(val) =>
                  setStep(val as "register" | "login" | "verify")
                }
              >
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="login">Login</TabsTrigger>
                  <TabsTrigger value="register">Sign Up</TabsTrigger>
                </TabsList>


                {/* Login Tab */}
                <TabsContent value="login">
                  <form onSubmit={(e) => handleSendOTP(false, e)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone-login">Phone Number</Label>
                      <Input
                        id="phone-login"
                        type="text"
                        placeholder="Enter your WhatsApp number"
                        value={formData.phoneNumber}
                        onChange={(e) =>
                          setFormData({ ...formData, phoneNumber: e.target.value })
                        }
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      variant="gradient"
                      disabled={loading}
                    >
                      {loading ? "Sending OTP..." : "Send OTP"}
                    </Button>
                  </form>
                </TabsContent>


                {/* Sign Up Tab */}
                <TabsContent value="register">
                  <form
                    onSubmit={(e) => handleSendOTP(true, e)}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input
                        id="fullName"
                        type="text"
                        placeholder="Enter your full name"
                        value={formData.fullName}
                        onChange={(e) =>
                          setFormData({ ...formData, fullName: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="text"
                        placeholder="Enter your WhatsApp number (10 digits)"
                        value={formData.phoneNumber}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            phoneNumber: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      variant="gradient"
                      disabled={loading}
                    >
                      {loading ? "Sending OTP..." : "Send OTP"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
