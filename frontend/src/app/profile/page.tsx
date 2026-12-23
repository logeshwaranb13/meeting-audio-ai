
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = "";

type Profile = {
  id: number;
  full_name: string;
  email: string;
  profile_photo: string | null;
  is_active: boolean;
};

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("access_token");
  };

  const loadProfile = useCallback(async () => {
    const savedToken = getToken();

    if (!savedToken) {
      router.replace("/login");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${savedToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("access_token");
          router.replace("/login");
          return;
        }
        throw new Error("Unable to load profile.");
      }

      const data: Profile = await response.json();

      setProfile(data);
      setFullName(data.full_name);
      setEmail(data.email);
      setError("");
    } catch {
      setError("Unable to load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void loadProfile();
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loadProfile]);

  async function saveProfile() {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    if (!fullName.trim() || !email.trim()) {
      setError("Please enter your name and email.");
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API}/api/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Profile update failed.");
      }

      setProfile(data);
      setFullName(data.full_name);
      setEmail(data.email);
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  }

  async function uploadPhoto() {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    if (!photo) {
      setError("Please select a photo first.");
      return;
    }

    setMessage("");
    setError("");

    const formData = new FormData();
    formData.append("photo", photo);

    try {
      const response = await fetch(`${API}/api/auth/profile-photo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Photo upload failed.");
      }

      setPhoto(null);
      await loadProfile();
      setMessage("Profile photo uploaded successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    }
  }

  async function removePhoto() {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API}/api/auth/profile-photo`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Photo removal failed.");
      }

      await loadProfile();
      setMessage("Profile photo removed successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo removal failed.");
    }
  }

  async function changePassword() {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    if (!currentPassword || !newPassword) {
      setError("Please enter both passwords.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API}/api/auth/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Password change failed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password changed successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password change failed.");
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading profile...
      </main>
    );
  }

  const photoUrl = profile?.profile_photo
    ? profile.profile_photo.startsWith("http")
      ? `/profile-photos/${profile.profile_photo.split("/").pop()}`
      : profile.profile_photo
    : null;

  return (
    <main className="min-h-screen bg-slate-950 text-white px-5 py-10">
      <div className="max-w-3xl mx-auto">

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Profile</h1>
            <p className="text-slate-400 mt-2">
              Manage your account information
            </p>
          </div>

          <button
            onClick={logout}
            className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>

        {message && (
          <p className="mb-5 rounded-lg bg-green-900/40 p-3 text-green-300">
            {message}
          </p>
        )}

        {error && (
          <p className="mb-5 rounded-lg bg-red-900/40 p-3 text-red-300">
            {error}
          </p>
        )}

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-semibold mb-5">Profile Photo</h2>

          <div className="flex items-center gap-5 mb-5">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-2 border-cyan-500"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-slate-700 flex items-center justify-center text-3xl">
                {fullName.charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <p className="font-semibold">{fullName}</p>
              <p className="text-sm text-slate-400">{email}</p>
            </div>
          </div>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-300 mb-4"
          />

          <div className="flex flex-wrap gap-3">
            <button
              onClick={uploadPhoto}
              className="bg-cyan-600 hover:bg-cyan-700 px-5 py-2 rounded-lg"
            >
              Upload Photo
            </button>

            {profile?.profile_photo && (
              <button
                onClick={removePhoto}
                className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg"
              >
                Remove Photo
              </button>
            )}
          </div>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-semibold mb-5">
            Personal Information
          </h2>

          <label className="block text-sm mb-2">Full Name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 mb-4 outline-none focus:border-cyan-500"
          />

          <label className="block text-sm mb-2">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 mb-5 outline-none focus:border-cyan-500"
          />

          <button
            onClick={saveProfile}
            className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-lg font-semibold"
          >
            Save Profile
          </button>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-xl font-semibold mb-5">Change Password</h2>

          <label className="block text-sm mb-2">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 mb-4"
          />

          <label className="block text-sm mb-2">New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 p-3 mb-5"
          />

          <button
            onClick={changePassword}
            className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-lg font-semibold"
          >
            Change Password
          </button>
        </section>

      </div>
    </main>
  );
}
