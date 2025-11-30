declare interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name?: string;
  description?: string;
  order_id: string;
  handler: (response: any) => void;
  modal?: {
    ondismiss: () => void;
  };
  theme?: {
    color: string;
  };
}

declare class Razorpay {
  constructor(options: RazorpayOptions);
  open(): void;
}

interface Window {
  Razorpay: typeof Razorpay;
}
