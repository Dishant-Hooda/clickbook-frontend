import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function AddressConfirmModal({ open, onClose, onConfirmed }) {
  const [address, setAddress] = useState({
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  // Load saved address
  useEffect(() => {
    async function loadAddress() {
      if (!open) return;
      try {
        const { data } = await api.get(`/api/user/${user.phoneNumber}/`);
        setAddress({
          address_line_1: data.address_line_1 || "",
          address_line_2: data.address_line_2 || "",
          city: data.city || "",
          state: data.state || "",
          pincode: data.pincode || "",
        });
      } catch (err) {
        console.error("Address load failed:", err);
      }
    }
    loadAddress();
  }, [open]);

  // --------------------------- VALIDATION ---------------------------
  const validate = () => {
    if (!address.address_line_1.trim()) return "Address Line 1 is required";
    if (!address.city.trim()) return "City is required";
    if (!address.state.trim()) return "State is required";
    if (!address.pincode.trim()) return "Pincode is required";
    if (address.pincode.length !== 6) return "Pincode must be 6 digits";

    return null;
  };

  const handleSave = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");

    try {
      await api.patch(`/api/user/${user.phoneNumber}/`, address);
      onConfirmed(address); 
      onClose();
    } catch (err) {
      alert("Failed to save address.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[999] px-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">

        <h2 className="text-xl font-bold mb-3">Delivery Address</h2>

        {error && (
          <p className="text-red-600 bg-red-100 px-3 py-2 rounded mb-3 text-sm">
            ⚠ {error}
          </p>
        )}

        <div className="space-y-3">
          {/* Required Fields */}
          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="ADDRESS LINE 1 (Required)"
            value={address.address_line_1}
            onChange={(e) => setAddress({ ...address, address_line_1: e.target.value })}
          />

          {/* Optional */}
          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="ADDRESS LINE 2 (Optional)"
            value={address.address_line_2}
            onChange={(e) => setAddress({ ...address, address_line_2: e.target.value })}
          />

          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="CITY (Required)"
            value={address.city}
            onChange={(e) => setAddress({ ...address, city: e.target.value })}
          />

          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="STATE (Required)"
            value={address.state}
            onChange={(e) => setAddress({ ...address, state: e.target.value })}
          />

          <input
            className="w-full border px-3 py-2 rounded"
            placeholder="PINCODE (Required - 6 digits)"
            maxLength={6}
            value={address.pincode}
            onChange={(e) => setAddress({ ...address, pincode: e.target.value.replace(/\D/g, "") })}
          />
        </div>

        <div className="flex justify-end gap-3 mt-5">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Confirm Address"}
          </Button>
        </div>

      </div>
    </div>
  );
}
