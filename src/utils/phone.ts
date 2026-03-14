export function normalizePhone(phone: string) {
  phone = phone.replace(/\D/g, "");

  // remove existing 91
  if (phone.startsWith("91") && phone.length === 12) {
    phone = phone.slice(2);
  }

  return "+91" + phone.slice(-10);
}