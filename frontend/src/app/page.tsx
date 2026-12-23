
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Meeting = {
  meeting_id: number;
  title: string;
  audio_filename: string;
  status: string;
  created_at: string;
};

export default function Home() {
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeSource, setActiveSource] = useState("Local Device");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // Check whether the user is logged in.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
      } else {
        setAuthChecked(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  // Format file size.
  const formatSize = (bytes: number) => {
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  // Get meeting history from backend.
  const fetchMeetings = useCallback(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(`${API_URL}/api/meetings/`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load meeting history."
        );
      }

      setMeetings(data.meetings || []);
    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : "Unable to load meeting history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [API_URL, router]);

  // Load meeting history after authentication.
  useEffect(() => {
    if (!authChecked) return;

    const timer = window.setTimeout(() => {
      void fetchMeetings();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [authChecked, fetchMeetings]);

  // Select upload source.
  const selectSource = (source: string) => {
    setActiveSource(source);
    setSelectedFile(null);
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (source !== "Local Device") {
      setMessage(
        `${source} integration will be connected in the next development step.`
      );
    }
  };

  // Validate selected audio file.
  const handleFile = (file?: File) => {
    if (!file) return;

    const allowed = [".mp3", ".wav", ".m4a"];

    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowed.includes(extension)) {
      setSelectedFile(null);
      setMessage("Please select an MP3, WAV or M4A audio file.");
      return;
    }

    if (file.size > 1024 * 1024 * 1024) {
      setSelectedFile(null);
      setMessage("File size must not exceed 1 GB.");
      return;
    }

    setSelectedFile(file);
    setMessage("Audio file selected successfully.");
  };

  // Upload audio to FastAPI backend.
  const uploadAudio = async () => {
    if (!selectedFile) {
      setMessage("Please select an audio file first.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setUploading(true);
    setMessage("Uploading your meeting audio...");

    try {
      const formData = new FormData();

      formData.append("file", selectedFile);

      const title = selectedFile.name.replace(/\.[^/.]+$/, "");
      formData.append("title", title);

      const response = await fetch(`${API_URL}/api/meetings/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Audio upload failed.");
      }

      setMessage(
        `Audio uploaded successfully! Meeting ID: ${data.meeting_id}`
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchMeetings();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to upload audio. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  // Logout.
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    router.replace("/login");
  };

  // Show loading screen while checking login.
  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1020] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <p className="text-sm text-gray-300">
            Checking login...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1020] text-white md:flex">

      {/* Sidebar */}
      <aside className="w-full border-b border-white/10 bg-[#10172a] p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
            M
          </div>

          <div>
            <h1 className="text-lg font-bold">Meeting Audio AI</h1>
            <p className="text-xs text-gray-400">
              Smart Meeting Assistant
            </p>
          </div>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Workspace
        </p>

        <nav className="space-y-2">
          <a
            href="#"
            className="block rounded-xl bg-blue-600/20 px-4 py-3 text-sm font-medium text-blue-400"
          >
            ◫ Dashboard
          </a>

          <a
            href="#upload"
            className="block rounded-xl px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
          >
            ↑ Upload Meeting
          </a>

          <a
            href="#history"
            className="block rounded-xl px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
          >
            ◷ Meeting History
          </a>

          <a
            href="#reports"
            className="block rounded-xl px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
          >
            ▤ Reports
          </a>

          <a
            href="/profile"
            className="block rounded-xl px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
          >
            👤 My Profile
          </a>

          <button
            onClick={handleLogout}
            className="w-full rounded-xl px-4 py-3 text-left text-sm text-red-400 hover:bg-red-500/10"
          >
            ↪ Logout
          </button>
        </nav>

        <div className="mt-10 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
          <p className="text-sm font-semibold text-blue-300">
            AI Assistant
          </p>

          <p className="mt-2 text-xs leading-5 text-gray-400">
            Convert meeting recordings into useful requirements and reports.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">

        {/* Header */}
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-400">
              Workspace / Dashboard
            </p>

            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Meeting Dashboard
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Upload recorded meetings and generate AI-powered documentation.
            </p>
          </div>

          <div className="rounded-full border border-white/10 bg-[#151e33] px-4 py-2 text-sm text-gray-300">
            ● System Dashboard
          </div>
        </header>

        {/* Statistics */}
        <section className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <div className="rounded-2xl border border-white/10 bg-[#151e33] p-5">
            <p className="text-sm text-gray-400">Total Meetings</p>

            <h3 className="mt-3 text-3xl font-bold">
              {historyLoading ? "..." : meetings.length}
            </h3>

            <p className="mt-2 text-xs text-gray-500">
              Total uploaded meetings
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#151e33] p-5">
            <p className="text-sm text-gray-400">Reports Generated</p>

            <h3 className="mt-3 text-3xl font-bold">--</h3>

            <p className="mt-2 text-xs text-gray-500">
              Report integration pending
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#151e33] p-5 sm:col-span-2 xl:col-span-1">
            <p className="text-sm text-gray-400">AI Processing</p>

            <h3 className="mt-3 text-3xl font-bold text-blue-400">
              Ready
            </h3>

            <p className="mt-2 text-xs text-gray-500">
              Waiting for audio processing integration
            </p>
          </div>

        </section>

        {/* Upload Section */}
        <section id="upload" className="mb-9">

          <div className="mb-5">
            <h3 className="text-xl font-bold">Upload Meeting Audio</h3>

            <p className="mt-1 text-sm text-gray-400">
              Choose an existing recorded audio file from your storage.
            </p>
          </div>

          {/* Upload Sources */}
          <div className="mb-5 grid gap-4 md:grid-cols-3">

            <button
              onClick={() => selectSource("Local Device")}
              className={`rounded-2xl border p-5 text-left transition ${
                activeSource === "Local Device"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 bg-[#151e33] hover:border-white/30"
              }`}
            >
              <span className="text-3xl">💻</span>
              <h4 className="mt-4 font-semibold">Local Device</h4>
              <p className="mt-2 text-xs text-gray-400">
                Upload from your computer.
              </p>
              <p className="mt-3 text-xs text-blue-400">
                Select local files →
              </p>
            </button>

            <button
              onClick={() => selectSource("Google Drive")}
              className={`rounded-2xl border p-5 text-left transition ${
                activeSource === "Google Drive"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 bg-[#151e33] hover:border-white/30"
              }`}
            >
              <span className="text-3xl">📁</span>
              <h4 className="mt-4 font-semibold">Google Drive</h4>
              <p className="mt-2 text-xs text-gray-400">
                Import an existing Drive recording.
              </p>
              <p className="mt-3 text-xs text-blue-400">
                Connect Drive →
              </p>
            </button>

            <button
              onClick={() => selectSource("Microsoft OneDrive")}
              className={`rounded-2xl border p-5 text-left transition ${
                activeSource === "Microsoft OneDrive"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/10 bg-[#151e33] hover:border-white/30"
              }`}
            >
              <span className="text-3xl">☁️</span>
              <h4 className="mt-4 font-semibold">Microsoft OneDrive</h4>
              <p className="mt-2 text-xs text-gray-400">
                Import from OneDrive storage.
              </p>
              <p className="mt-3 text-xs text-blue-400">
                Connect OneDrive →
              </p>
            </button>

          </div>

          {/* Local Device Upload */}
          {activeSource === "Local Device" && (
            <div className="rounded-2xl border border-dashed border-blue-500/50 bg-[#151e33] p-6 sm:p-10">

              <div className="mx-auto max-w-xl text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/15 text-3xl">
                  ↑
                </div>

                <h4 className="mt-5 text-lg font-semibold">
                  Select your meeting recording
                </h4>

                <p className="mt-2 text-sm text-gray-400">
                  Choose an already-recorded audio file from your computer.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4"
                  className="hidden"
                  onChange={(event) =>
                    handleFile(event.target.files?.[0])
                  }
                />

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="mt-6 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                  Browse Audio Files
                </button>

                <p className="mt-4 text-xs text-gray-500">
                  Supported: MP3, WAV, M4A · Maximum size: 1 GB
                </p>

                {selectedFile && (
                  <div className="mt-6 rounded-xl border border-white/10 bg-[#0b1020] p-4 text-left">

                    <p className="text-sm font-semibold text-green-400">
                      ✓ Selected Audio
                    </p>

                    <p className="mt-2 break-all text-sm">
                      {selectedFile.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {formatSize(selectedFile.size)}
                    </p>

                    <button
                      onClick={uploadAudio}
                      disabled={uploading}
                      className="mt-4 w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {uploading ? "Uploading Audio..." : "Upload Audio"}
                    </button>

                  </div>
                )}

                {message && (
                  <p
                    className="mt-5 break-words text-sm text-blue-300"
                    role="status"
                  >
                    {message}
                  </p>
                )}

              </div>
            </div>
          )}

          {/* Cloud Storage Placeholder */}
          {activeSource !== "Local Device" && (
            <div className="rounded-2xl border border-white/10 bg-[#151e33] p-8 text-center">

              <p className="text-3xl">☁️</p>

              <h4 className="mt-4 font-semibold">{activeSource}</h4>

              <p className="mt-2 text-sm text-gray-400">
                {message}
              </p>

              <p className="mt-3 text-xs text-gray-500">
                Cloud authentication and file import will be implemented next.
              </p>

            </div>
          )}

        </section>

        {/* Meeting History */}
        <section id="history" className="mb-9">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h3 className="text-xl font-bold">Recent Meetings</h3>

              <p className="mt-1 text-sm text-gray-400">
                Your uploaded meeting recordings.
              </p>
            </div>

            <button
              onClick={() => void fetchMeetings()}
              disabled={historyLoading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500 disabled:opacity-50"
            >
              {historyLoading ? "Refreshing..." : "Refresh History"}
            </button>

          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#151e33]">

            <div className="grid grid-cols-1 gap-3 border-b border-white/10 px-5 py-4 text-xs font-semibold text-gray-400 sm:grid-cols-4">
              <span>MEETING</span>
              <span>AUDIO FILE</span>
              <span>UPLOAD DATE</span>
              <span>STATUS</span>
            </div>

            {historyLoading && (
              <p className="p-8 text-center text-sm text-gray-400">
                Loading meeting history...
              </p>
            )}

            {!historyLoading && historyError && (
              <div className="p-8 text-center">
                <p className="text-sm text-red-400">{historyError}</p>

                <button
                  onClick={() => void fetchMeetings()}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500"
                >
                  Try Again
                </button>
              </div>
            )}

            {!historyLoading && !historyError && meetings.length === 0 && (
              <p className="p-8 text-center text-sm text-gray-400">
                No meetings uploaded yet.
              </p>
            )}

            {!historyLoading &&
              !historyError &&
              meetings.map((meeting) => (
                <div
                  key={meeting.meeting_id}
                  className="grid grid-cols-1 gap-3 border-b border-white/5 px-5 py-5 text-sm last:border-0 sm:grid-cols-4 sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {meeting.title}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Meeting ID: {meeting.meeting_id}
                    </p>
                  </div>

                  <p className="break-all text-xs text-gray-400">
                    {meeting.audio_filename}
                  </p>

                  <p className="text-xs text-gray-400">
                    {new Date(meeting.created_at).toLocaleString("en-IN")}
                  </p>

                  <div>
                    <span className="inline-block rounded-full bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                      {meeting.status}
                    </span>
                  </div>
                </div>
              ))}

          </div>

        </section>

        {/* Reports */}
        <section
          id="reports"
          className="rounded-2xl border border-white/10 bg-[#151e33] p-6"
        >
          <h3 className="text-lg font-bold">AI Reports</h3>

          <p className="mt-2 text-sm text-gray-400">
            Your generated meeting summaries and requirements documents will be available here.
          </p>
        </section>

        {/* Footer */}
        <footer className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-gray-500">
          Meeting Audio AI · Intelligent Meeting Documentation
        </footer>

      </main>
    </div>
  );
}
