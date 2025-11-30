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

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.patch(`/api/user/${user.phoneNumber}/`, address);
      onConfirmed(address); // send to parent
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to save address.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[999] px-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        <h2 className="text-xl font-bold mb-4">Delivery Address</h2>

        <div className="space-y-3">
          {/* Address fields */}
          {["address_line_1","address_line_2","city","state","pincode"].map((field) => (
            <input
              key={field}
              className="w-full border px-3 py-2 rounded"
              placeholder={field.replace(/_/g, " ").toUpperCase()}
              value={address[field]}
              onChange={(e) =>
                setAddress({ ...address, [field]: e.target.value })
              }
            />
          ))}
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
