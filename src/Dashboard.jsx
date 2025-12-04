import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import gsap from "gsap";
import bgImage from "./images/bg5.jpg";

function Typewriter({ text, onComplete }) {
  const [displayedText, setDisplayedText] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText((prev) => prev + text.charAt(index));
        setIndex((prev) => prev + 1);
      }, 10); // Adjust speed here (lower is faster)
      return () => clearTimeout(timeout);
    } else {
      if (onComplete) onComplete();
    }
  }, [index, text, onComplete]);

  return (
    <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-slate-900/50 prose-pre:border prose-pre:border-slate-700 max-w-none text-slate-300">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {displayedText}
      </ReactMarkdown>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const API = "http://127.0.0.1:8000";
  const username = localStorage.getItem("name") || "User";
  const userEmail = localStorage.getItem("email") || "user@neural.net";
  const userId = localStorage.getItem("user_id");
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Profile States
  const [showProfile, setShowProfile] = useState(false);
  const [userDocuments, setUserDocuments] = useState([]);
  const [fetchingDocs, setFetchingDocs] = useState(false);

  const chatContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const sidebarRef = useRef(null);
  const mainRef = useRef(null);
  const profileModalRef = useRef(null);

  if (!userId) navigate("/login");

  // Initial Entrance Animation
  useEffect(() => {
    const tl = gsap.timeline();

    tl.fromTo(sidebarRef.current,
      { x: -50, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.8, ease: "power3.out" }
    )
      .fromTo(mainRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" },
        "-=0.6"
      );
  }, []);

  // Profile Modal Animation
  useEffect(() => {
    if (showProfile && profileModalRef.current) {
      gsap.fromTo(profileModalRef.current,
        { opacity: 0, scale: 0.95, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: "back.out(1.2)" }
      );
      fetchDocuments();
    }
  }, [showProfile]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

    // Animate new message
    if (messages.length > 0) {
      const lastMsg = chatContainerRef.current.lastElementChild;
      if (lastMsg) {
        gsap.fromTo(lastMsg,
          { opacity: 0, y: 20, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.2)" }
        );
      }
    }
  }, [messages]);

  async function fetchDocuments() {
    setFetchingDocs(true);
    try {
      const res = await fetch(`${API}/documents?user_id=${userId}`);
      const data = await res.json();
      setUserDocuments(data.documents || []);
    } catch (error) {
      console.error("Failed to fetch documents", error);
    } finally {
      setFetchingDocs(false);
    }
  }

  async function deleteDocument(filename) {
    if (!window.confirm(`Are you sure you want to delete ${filename}?`)) return;

    try {
      const res = await fetch(`${API}/documents/delete?user_id=${userId}&filename=${filename}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (data.status === "deleted") {
        setUserDocuments((prev) => prev.filter((doc) => doc !== filename));
      } else {
        alert("Failed to delete document");
      }
    } catch (error) {
      console.error("Failed to delete document", error);
      alert("Error deleting document");
    }
  }

  async function uploadDoc(e) {
    e.preventDefault();

    if (!file) return alert("Choose a file!");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      await fetch(`${API}/upload?user_id=${userId}`, {
        method: "POST",
        body: formData,
      });
      alert("Document uploaded successfully!");
      if (showProfile) fetchDocuments(); // Refresh list if profile is open
    } catch (error) {
      console.error(error);
      alert("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function askQuestion(e) {
    e.preventDefault();
    if (!question.trim()) return;

    const userMsg = { role: "user", text: question };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, question: userMsg.text }),
      });

      const data = await res.json();
      const aiMsg = { role: "ai", text: data.answer };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      alert("Failed to get answer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 overflow-hidden relative">
      {/* Background Image */}
      <div
        className="absolute inset-0 z-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Background Glows */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-900/10 blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/10 blur-[120px] animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Grid Overlay */}
      <div
        className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "40px 40px"
        }}
      />

      {/* Navbar */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 group cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(6,182,212,0.15)] border border-cyan-500/30 group-hover:shadow-[0_0_25px_rgba(6,182,212,0.3)] transition-all duration-300">
                <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-400 tracking-tight font-display">
                  NeuralGate
                </span>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest leading-none">Welcome, {username}</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowProfile(true)}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-cyan-400 hover:bg-cyan-950/30 rounded-lg transition-all border border-transparent hover:border-cyan-900/50 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Profile
              </button>
              <button
                onClick={() => {
                  localStorage.clear();
                  navigate("/login");
                }}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-red-400 hover:bg-red-950/30 rounded-lg transition-all border border-transparent hover:border-red-900/50 flex items-center gap-2 group"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 group-hover:bg-red-500 transition-colors"></span>
                Terminate
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-8rem)]">

          {/* Left Sidebar - Upload */}
          <div ref={sidebarRef} className="lg:col-span-4 space-y-6 flex flex-col">
            <div className="glass-panel p-6 rounded-2xl flex-none border border-slate-800 hover:border-cyan-500/30 transition-colors duration-300">
              <h2 className="text-sm font-bold mb-4 text-slate-200 flex items-center gap-2 uppercase tracking-wider">
                <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Data Ingestion
              </h2>

              <div className="space-y-4">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl opacity-10 group-hover:opacity-30 transition duration-500 blur"></div>
                  <input
                    type="file"
                    className="relative w-full text-xs text-slate-400 file:mr-4 file:py-3 file:px-4 file:rounded-l-xl file:border-0 file:text-xs file:font-bold file:uppercase file:bg-slate-800 file:text-cyan-400 hover:file:bg-slate-700 cursor-pointer border border-slate-700 rounded-xl bg-slate-900/80 focus:outline-none focus:border-cyan-500/50 transition-all font-mono"
                    onChange={(e) => setFile(e.target.files[0])}
                  />
                </div>

                <button
                  onClick={uploadDoc}
                  disabled={uploading || !file}
                  className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs uppercase tracking-wider p-3 rounded-xl shadow-lg shadow-cyan-500/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 group"
                >
                  {uploading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      Upload to Vector DB
                      <svg className="w-4 h-4 group-hover:translate-y-[-2px] transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl flex-1 overflow-y-auto custom-scrollbar border border-slate-800">
              <h3 className="text-xs font-bold mb-4 text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
                System Status
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-800/50 hover:border-cyan-500/20 transition-colors group">
                  <span className="text-xs text-slate-400 font-mono group-hover:text-cyan-400 transition-colors">UPLINK</span>
                  <span className="flex items-center gap-2 text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full uppercase tracking-wider">
                    Stable
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-800/50 hover:border-cyan-500/20 transition-colors group">
                  <span className="text-xs text-slate-400 font-mono group-hover:text-cyan-400 transition-colors">MODEL</span>
                  <span className="text-[10px] font-bold text-cyan-400 bg-cyan-400/10 px-2 py-1 rounded-full uppercase tracking-wider">
                    Gemini 2.5
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-800/50 hover:border-cyan-500/20 transition-colors group">
                  <span className="text-xs text-slate-400 font-mono group-hover:text-cyan-400 transition-colors">LATENCY</span>
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-400/10 px-2 py-1 rounded-full uppercase tracking-wider font-mono">
                    42ms
                  </span>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-800/50">
                  <p className="text-[10px] text-slate-500 mb-3 uppercase tracking-widest font-bold">Protocols:</p>
                  <ul className="space-y-2 text-xs text-slate-400 font-mono">
                    <li className="flex items-center gap-2">
                      <span className="text-cyan-500">›</span> Upload PDF/Text
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-cyan-500">›</span> Query Context
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-cyan-500">›</span> Analyze Output
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Right Main - Chat */}
          <div ref={mainRef} className="lg:col-span-8 h-full">
            <div className={`glass-panel rounded-2xl flex flex-col h-full transition-all duration-500 border border-slate-800 ${loading ? 'shadow-[0_0_30px_rgba(6,182,212,0.15)] border-cyan-500/30' : ''}`}>

              {/* Chat Header */}
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/30 rounded-t-2xl backdrop-blur-md">
                <h2 className="text-xs font-bold text-slate-300 flex items-center gap-2 uppercase tracking-widest">
                  <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  Live Interaction
                </h2>
                {loading && (
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                    </span>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest animate-pulse">
                      Processing Query
                    </span>
                  </div>
                )}
              </div>

              {/* Chat Area */}
              <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar scroll-smooth">
                {messages.length === 0 && !loading && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-4">
                    <div className="w-24 h-24 rounded-2xl bg-slate-900/50 border border-slate-800 flex items-center justify-center relative group">
                      <div className="absolute inset-0 bg-cyan-500/5 rounded-2xl blur-xl group-hover:bg-cyan-500/10 transition-all duration-500"></div>
                      <svg className="w-10 h-10 text-slate-700 group-hover:text-cyan-500/50 transition-colors duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">System Ready • Awaiting Input</p>
                  </div>
                )}

                {messages.map((msg, index) => (
                  <div key={index} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`${msg.role === "user"
                        ? "bg-gradient-to-br from-cyan-600/90 to-blue-600/90 text-white rounded-tr-none shadow-lg shadow-cyan-900/20 border border-cyan-500/20"
                        : "bg-slate-900/80 border border-slate-700 text-slate-300 rounded-tl-none shadow-lg"
                        } px-6 py-4 rounded-2xl max-w-[85%] backdrop-blur-sm`}
                    >
                      {msg.role === "ai" ? (
                        <div className="leading-relaxed">
                          <Typewriter text={msg.text} />
                        </div>
                      ) : (
                        <p className="leading-relaxed text-sm">{msg.text}</p>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-900/80 border border-slate-700 px-6 py-4 rounded-2xl rounded-tl-none shadow-lg flex items-center gap-3">
                      <div className="flex space-x-1">
                        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                      <span className="text-xs text-cyan-400 font-mono uppercase tracking-wider">Analyzing Vector Space...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-slate-800 bg-slate-900/50 rounded-b-2xl backdrop-blur-md">
                <div className="flex gap-3 relative">
                  <textarea
                    rows="1"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        askQuestion(e);
                      }
                    }}
                    placeholder="Execute query..."
                    className="flex-1 bg-slate-950/50 border border-slate-700 text-slate-200 placeholder-slate-600 p-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500 resize-none transition-all font-mono text-sm shadow-inner"
                  ></textarea>
                  <button
                    onClick={askQuestion}
                    disabled={loading || !question.trim()}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white p-4 rounded-xl shadow-lg shadow-cyan-600/20 transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none group"
                  >
                    <svg className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </div>
                <div className="flex justify-between items-center mt-2 px-1">
                  <p className="text-[10px] text-slate-600 font-mono flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
                    SECURE CONNECTION ESTABLISHED
                  </p>
                  <p className="text-[10px] text-slate-600 font-mono">PRESS ENTER TO SEND</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Profile Modal */}
      {showProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div
            ref={profileModalRef}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl relative overflow-hidden"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-100">User Profile</h2>
                  <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">Identity & Assets</p>
                </div>
              </div>
              <button
                onClick={() => setShowProfile(false)}
                className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-8">
              {/* User Details */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">User Identity</h3>
                <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-lg font-bold text-white shadow-lg shadow-cyan-500/20">
                    {username?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-100">{username}</p>
                    <p className="text-xs text-slate-500 font-mono mb-1">{userEmail}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-600 uppercase tracking-wider">ID:</span>
                      <code className="text-xs font-mono text-cyan-400/80 bg-cyan-950/30 px-1.5 py-0.5 rounded">{userId}</code>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Managed Documents</h3>
                  <span className="text-xs text-slate-600 font-mono">{userDocuments.length} FILES</span>
                </div>

                <div className="bg-slate-950/50 rounded-xl border border-slate-800 overflow-hidden max-h-[300px] overflow-y-auto custom-scrollbar">
                  {fetchingDocs ? (
                    <div className="p-8 flex flex-col items-center justify-center text-slate-500 gap-3">
                      <svg className="animate-spin h-6 w-6 text-cyan-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span className="text-xs font-mono">Retrieving Index...</span>
                    </div>
                  ) : userDocuments.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-sm">
                      No documents found in your knowledge base.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/50">
                      {userDocuments.map((doc, idx) => (
                        <div key={idx} className="p-3 flex items-center justify-between hover:bg-slate-900/50 transition-colors group">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-cyan-400 transition-colors">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <span className="text-sm text-slate-300 truncate font-mono">{doc}</span>
                          </div>
                          <button
                            onClick={() => deleteDocument(doc)}
                            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-950/30 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Delete Document"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setShowProfile(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
