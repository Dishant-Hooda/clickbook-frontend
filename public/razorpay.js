// Razorpay Test Integration Script
// This script loads the Razorpay checkout library for test payments

(function() {
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.async = true;
  document.head.appendChild(script);
})();