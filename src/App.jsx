import { useState, useEffect, useMemo } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import {
  Search, Bell, LayoutDashboard, TrendingUp, TrendingDown, Wallet, BarChart3,
  ArrowLeftRight, Target, User, Plus, Mail, Lock, Eye, EyeOff,
  GraduationCap, FileText, Download, Trash2, Calendar, DollarSign, Sparkles,
  CheckCircle, AlertTriangle, Lightbulb, Award, PiggyBank, Filter, X, Loader2,
} from "lucide-react";
import { auth, db, googleProvider } from "./firebase";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signOut, onAuthStateChanged, updateProfile,
} from "firebase/auth";
import {
  collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy, setDoc, getDoc, increment, updateDoc,
} from "firebase/firestore";

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/* MAA Monogram Logo */
function MAALogo({ size = 22, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className}>
      <text x="50%" y="54%" dominantBaseline="central" textAnchor="middle" fill="white" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="16" letterSpacing="-0.5">MAA</text>
    </svg>
  );
}

/* Star Rating Component */
function StarRating({ value, onChange, readonly = false }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button" disabled={readonly}
          className={`transition-all ${readonly ? "cursor-default" : "cursor-pointer hover:scale-110"}`}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          onClick={() => !readonly && onChange(star)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill={(hover || value) >= star ? "#FBBF24" : "none"} stroke={(hover || value) >= star ? "#FBBF24" : "#4B5563"} strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
        </button>
      ))}
    </div>
  );
}
const fmt = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => (b === 0 ? 0 : ((a / b) * 100).toFixed(1));
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const catColors = {
  "Part-Time Job": { bg: "rgba(16,185,129,0.2)", text: "#34D399" },
  Scholarship: { bg: "rgba(96,165,250,0.2)", text: "#93C5FD" },
  Allowance: { bg: "rgba(251,191,36,0.2)", text: "#FCD34D" },
  Freelance: { bg: "rgba(244,114,182,0.2)", text: "#F472B6" },
  Other: { bg: "rgba(148,163,184,0.2)", text: "#94A3B8" },
  "Food & Beverage": { bg: "rgba(244,114,182,0.2)", text: "#F472B6" },
  Transportation: { bg: "rgba(251,191,36,0.2)", text: "#FCD34D" },
  Education: { bg: "rgba(96,165,250,0.2)", text: "#93C5FD" },
  Shopping: { bg: "rgba(16,185,129,0.2)", text: "#34D399" },
  Entertainment: { bg: "rgba(251,146,60,0.2)", text: "#FB923C" },
  Bills: { bg: "rgba(129,140,248,0.2)", text: "#A5B4FC" },
  Travel: { bg: "rgba(45,212,191,0.2)", text: "#5EEAD4" },
  Savings: { bg: "rgba(167,139,250,0.2)", text: "#C4B5FD" },
  Electronics: { bg: "rgba(251,146,60,0.2)", text: "#FDBA74" },
};
const getCatStyle = (c) => catColors[c] || { bg: "rgba(148,163,184,0.2)", text: "#94A3B8" };
const pieColors = ["#818CF8", "#A78BFA", "#C084FC", "#F472B6", "#34D399", "#60A5FA", "#FBBF24", "#FB923C"];

const incomeCategories = ["Part-Time Job", "Scholarship", "Allowance", "Freelance", "Other"];
const expenseCategories = ["Food & Beverage", "Transportation", "Education", "Entertainment", "Shopping", "Bills", "Other"];
const goalCategories = ["Education", "Travel", "Savings", "Electronics", "Other"];

// Tooltip styling handled by CSS (neon effect in index.css)

// ─── REUSABLE UI ─────────────────────────────────────────────────────────────
function StatCard({ title, value, subtitle, icon, gradient }) {
  return (
    <div className={`rounded-xl p-5 ${gradient ? "" : "glass-card"}`} style={gradient ? { background: gradient } : {}}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-sm font-medium ${gradient ? "text-white/80" : "text-slate-400"}`}>{title}</span>
        {icon && <span className={gradient ? "text-white/50" : "text-purple-400/60"}>{icon}</span>}
      </div>
      <div className={`text-2xl font-bold ${gradient ? "text-white" : "text-white"}`}>{value}</div>
      {subtitle && <div className={`text-xs mt-1 ${gradient ? "text-white/60" : ""}`}>{subtitle}</div>}
    </div>
  );
}

function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-card rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 border border-purple-500/20" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, desc }) {
  return (
    <div className="text-center py-16 text-slate-500">
      <div className="flex justify-center mb-3 text-purple-400/40">{icon}</div>
      <div className="font-medium text-slate-400">{title}</div>
      <div className="text-sm mt-1 text-slate-500">{desc}</div>
    </div>
  );
}

function InputField({ label, icon, ...props }) {
  return (
    <div>
      <label className="text-sm font-medium text-slate-300 mb-1.5 block">{label}</label>
      <div className="flex items-center bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5">
        {icon && <span className="mr-2 text-purple-400/60">{icon}</span>}
        <input className="bg-transparent outline-none text-sm flex-1 text-slate-200 placeholder-slate-500" {...props} />
      </div>
    </div>
  );
}

// ─── SIDEBAR & TOPBAR ────────────────────────────────────────────────────────
function Sidebar({ active, setActive }) {
  const items = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "income", label: "Income", icon: TrendingUp },
    { id: "expenses", label: "Expenses", icon: TrendingDown },
    { id: "balance", label: "Balance", icon: Wallet },
    { id: "evaluation", label: "Evaluation", icon: BarChart3 },
    { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
    { id: "goals", label: "Goals", icon: Target },
    { id: "profile", label: "Profile", icon: User },
  ];
  return (
    <aside className="w-64 min-h-screen fixed left-0 top-0 z-30 border-r border-purple-500/10" style={{ background: "rgba(10,10,30,0.95)", backdropFilter: "blur(20px)" }}>
      <div className="flex items-center gap-3 px-5 py-5 border-b border-purple-500/10">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
          <img src="/MAA.png" alt="MAA" style={{ width: 60, height: 60 }} />
        </div>
        <div><div className="font-bold text-white text-base leading-tight">Finance Tracker</div><div className="text-xs text-purple-400">Student Edition</div></div>
      </div>
      <nav className="flex-1 py-3 px-3 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button key={item.id} onClick={() => setActive(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive ? "text-white" : "text-slate-400 hover:text-slate-200 hover:bg-white/5"}`} style={isActive ? { background: "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(59,130,246,0.2))", borderLeft: "3px solid #A78BFA" } : {}}>
              <Icon size={18} /><span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function TopBar({ user, onLogout, onSearch }) {
  const [q, setQ] = useState("");
  const initials = user?.displayName ? user.displayName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "U";
  const handleKey = (e) => { if (e.key === "Enter" && q.trim()) { onSearch(q.trim()); setQ(""); } };
  return (
    <header className="h-16 border-b border-purple-500/10 flex items-center justify-between px-6 sticky top-0 z-20" style={{ background: "rgba(10,10,30,0.8)", backdropFilter: "blur(20px)" }}>
      <div className="flex items-center bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 w-96"><Search size={16} className="text-purple-400/50 mr-2" /><input className="bg-transparent text-sm outline-none w-full text-slate-200 placeholder-slate-500" placeholder="Search transactions, categories... (Enter)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={handleKey} /></div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>{initials}</div>
          <div className="text-right"><div className="text-sm font-semibold text-white">{user?.displayName || "Student"}</div><div className="text-xs text-slate-400">{user?.email}</div></div>
        </div>
        <button onClick={onLogout} className="text-xs text-purple-400 hover:text-purple-300 ml-2">Logout</button>
      </div>
    </header>
  );
}

// ─── LOGIN / REGISTER ────────────────────────────────────────────────────────
function AuthPage() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ userCount: 0, avgRating: 0, totalSaved: 0 });

  // Fetch global stats on mount
  useEffect(() => {
    getDoc(doc(db, "stats", "global")).then((snap) => {
      if (snap.exists()) {
        const d = snap.data();
        const avg = d.ratingCount > 0 ? (d.ratingSum / d.ratingCount).toFixed(1) : "0.0";
        setStats({ userCount: d.userCount || 0, avgRating: avg, totalSaved: d.totalSaved || 0 });
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async () => {
    setError(""); setLoading(true);
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, "users", cred.user.uid, "data", "profile"), { fullName: name, email, phone: "", university: "", major: "", academicYear: "", rating: 0 });
        // Increment global user count
        try {
          await updateDoc(doc(db, "stats", "global"), { userCount: increment(1) });
        } catch {
          // If stats doc doesn't exist yet, create it
          await setDoc(doc(db, "stats", "global"), { userCount: 1, ratingCount: 0, ratingSum: 0, totalSaved: 0 });
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e) {
      const msgs = { "auth/email-already-in-use": "Email sudah terdaftar", "auth/weak-password": "Password minimal 6 karakter", "auth/invalid-email": "Format email salah", "auth/invalid-credential": "Email atau password salah" };
      setError(msgs[e.code] || e.message);
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      // Check if this is a new user
      const profileSnap = await getDoc(doc(db, "users", result.user.uid, "data", "profile"));
      if (!profileSnap.exists()) {
        await setDoc(doc(db, "users", result.user.uid, "data", "profile"), { fullName: result.user.displayName || "", email: result.user.email || "", phone: "", university: "", major: "", academicYear: "", rating: 0 });
        try { await updateDoc(doc(db, "stats", "global"), { userCount: increment(1) }); } catch { await setDoc(doc(db, "stats", "global"), { userCount: 1, ratingCount: 0, ratingSum: 0, totalSaved: 0 }); }
      }
    } catch (e) { setError(e.message); }
  };

  const fmtSaved = stats.totalSaved >= 1000000 ? `$${(stats.totalSaved / 1000000).toFixed(1)}M` : stats.totalSaved >= 1000 ? `$${(stats.totalSaved / 1000).toFixed(0)}K` : `$${stats.totalSaved}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-8 relative" style={{ background: "#050510" }}>
      <div className="milky-way" /><div className="stars-bg" /><div className="stars-bright" /><div className="nebula-glow" />
      <div className="shooting-stars"><div className="star-trail" /><div className="star-trail" /><div className="star-trail" /></div>
      <div className="flex rounded-2xl shadow-2xl overflow-hidden max-w-4xl w-full relative z-10" style={{ background: "rgba(15,15,46,0.8)", border: "1px solid rgba(139,92,246,0.2)", backdropFilter: "blur(20px)" }}>
        <div className="w-1/2 p-12 flex flex-col items-center justify-center" style={{ background: "linear-gradient(180deg, rgba(124,58,237,0.15), rgba(30,64,175,0.1))" }}>
          <div className="w-24 h-24 rounded-2xl flex items-center justify-center mb-6" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}><img src="/MAA.png" alt="MAA" style={{ width: 200, height: 123 }} /></div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-3">Student Finance Tracker</h1>
          <p className="text-slate-400 text-center text-sm mb-8">Take control of your finances with smart budgeting tools designed specifically for university students</p>
          <div className="flex gap-6">
            <div className="text-center"><div className="text-xl font-bold text-purple-400">{stats.userCount}+</div><div className="text-xs text-slate-500">Users</div></div>
            <div className="text-center"><div className="text-xl font-bold text-emerald-400">{fmtSaved}+</div><div className="text-xs text-slate-500">Tracked</div></div>
            <div className="text-center"><div className="text-xl font-bold text-yellow-400">{stats.avgRating}★</div><div className="text-xs text-slate-500">Rating</div></div>
          </div>
        </div>
        <div className="w-1/2 p-12 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-white mb-1">{mode === "login" ? "Welcome Back!" : "Create Account"}</h2>
          <p className="text-slate-400 text-sm mb-6">{mode === "login" ? "Sign in to your account to continue" : "Register a new account to get started"}</p>
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}
          {mode === "register" && (
            <div className="mb-4"><label className="text-sm font-medium text-slate-300 mb-1.5 block">Full Name</label><div className="flex items-center bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5"><User size={16} className="text-purple-400/50 mr-2" /><input className="bg-transparent outline-none text-sm flex-1 text-slate-200 placeholder-slate-500" placeholder="John Student" value={name} onChange={(e) => setName(e.target.value)} /></div></div>
          )}
          <label className="text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
          <div className="flex items-center bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5 mb-4"><Mail size={16} className="text-purple-400/50 mr-2" /><input className="bg-transparent outline-none text-sm flex-1 text-slate-200 placeholder-slate-500" placeholder="IfThenElse@anything.any" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <label className="text-sm font-medium text-slate-300 mb-1.5">Password</label>
          <div className="flex items-center bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5 mb-4">
            <Lock size={16} className="text-purple-400/50 mr-2" />
            <input className="bg-transparent outline-none text-sm flex-1 text-slate-200" type={showPw ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSubmit()} />
            <button onClick={() => setShowPw(!showPw)} className="text-purple-400/50 hover:text-purple-300">{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <button onClick={handleSubmit} disabled={loading} className="w-full text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-60 flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>
            {loading && <Loader2 size={16} className="animate-spin" />} {mode === "login" ? "Sign In" : "Create Account"}
          </button>
          <div className="flex items-center my-5"><div className="flex-1 h-px bg-purple-500/20" /><span className="px-3 text-xs text-slate-500">OR CONTINUE WITH</span><div className="flex-1 h-px bg-purple-500/20" /></div>
          <button onClick={handleGoogle} className="w-full border border-purple-500/20 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/5 flex items-center justify-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            Sign in with Google
          </button>
          <p className="text-center text-sm text-slate-500 mt-5">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button className="text-purple-400 hover:text-purple-300 font-medium" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── PAGES ───────────────────────────────────────────────────────────────────

function DashboardPage({ incomes, expenses, goals }) {
  const now = new Date(); const thisMonth = now.getMonth(); const thisYear = now.getFullYear();
  const monthlyIncome = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, i) => s + i.amount, 0);
  const monthlyExpense = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, e) => s + e.amount, 0);
  const totalBalance = incomes.reduce((s, i) => s + i.amount, 0) - expenses.reduce((s, e) => s + e.amount, 0);
  const savingsRate = monthlyIncome > 0 ? (((monthlyIncome - monthlyExpense) / monthlyIncome) * 100).toFixed(1) : "0.0";

  const chartData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) { const m = new Date(thisYear, thisMonth - i, 1); const mInc = incomes.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0); const mExp = expenses.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0); data.push({ month: monthNames[m.getMonth()], income: mInc, expense: mExp }); }
    return data;
  }, [incomes, expenses, thisMonth, thisYear]);

  const spendingByCat = useMemo(() => {
    const map = {}; expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).forEach((e) => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).map(([name, value], i) => ({ name, value, color: pieColors[i % pieColors.length] }));
  }, [expenses, thisMonth, thisYear]);

  const recent = useMemo(() => [...incomes.map((i) => ({ ...i, type: "income" })), ...expenses.map((e) => ({ ...e, type: "expense" }))].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5), [incomes, expenses]);
  const healthScore = Math.min(100, Math.round((savingsRate > 20 ? 30 : savingsRate * 1.5) + (monthlyExpense <= monthlyIncome ? 35 : 15) + (goals.length > 0 ? 20 : 0) + (incomes.length + expenses.length > 5 ? 15 : 5)));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl p-8 text-white" style={{ background: "linear-gradient(135deg, #4C1D95, #1E3A8A, #7C3AED)" }}>
        <h1 className="text-2xl font-bold">Welcome back! 👋</h1>
        <p className="text-purple-200 mt-1">Here's your financial overview for {monthNames[thisMonth]} {thisYear}</p>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Total Balance" value={`$${fmt(totalBalance)}`} icon={<Wallet size={18} />} />
        <StatCard title="Monthly Income" value={`$${fmt(monthlyIncome)}`} icon={<TrendingUp size={18} />} />
        <StatCard title="Monthly Expenses" value={`$${fmt(monthlyExpense)}`} icon={<TrendingDown size={18} />} />
        <StatCard title="Savings Rate" value={`${savingsRate}%`} icon={<PiggyBank size={18} />} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 glass-card rounded-xl p-5">
          <h3 className="font-semibold text-white">Income vs Expenses</h3>
          <p className="text-xs text-slate-400 mb-4">Your financial trend over the last 6 months</p>
          {chartData.some((d) => d.income > 0 || d.expense > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" /><XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94A3B8" }} /><YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} /><Tooltip /><Area type="monotone" dataKey="income" stroke="#818CF8" fill="rgba(129,140,248,0.15)" strokeWidth={2} /><Area type="monotone" dataKey="expense" stroke="#F472B6" fill="rgba(244,114,182,0.1)" strokeWidth={2} /></AreaChart>
            </ResponsiveContainer>
          ) : <EmptyState icon={<BarChart3 size={40} />} title="No data yet" desc="Add income and expenses to see your chart" />}
        </div>
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-semibold text-white">Spending Categories</h3>
          <p className="text-xs text-slate-400 mb-2">This month breakdown</p>
          {spendingByCat.length > 0 ? (<>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={spendingByCat} cx="50%" cy="50%" innerRadius={45} outerRadius={80} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false}>{spendingByCat.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip formatter={(v) => `$${fmt(v)}`} /></PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-2">{spendingByCat.map((c, i) => <div key={i} className="flex items-center gap-2 text-xs"><span className="w-2 h-2 rounded-full" style={{ background: c.color }} /><span className="text-slate-400">{c.name}</span><span className="ml-auto font-medium text-slate-300">${fmt(c.value)}</span></div>)}</div>
          </>) : <EmptyState icon={<PiggyBank size={36} />} title="No expenses yet" desc="Add expenses to see breakdown" />}
        </div>
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white mb-4">Recent Transactions</h3>
        {recent.length > 0 ? (
          <div className="space-y-3">{recent.map((t, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-purple-500/10 last:border-0">
              <div><div className="text-sm font-medium text-slate-200">{t.description}</div><div className="text-xs text-slate-500">{t.category}</div></div>
              <div className="text-right"><div className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-400" : "text-pink-400"}`}>{t.type === "income" ? "+" : "-"}${fmt(t.amount)}</div><div className="text-xs text-slate-500">{t.date}</div></div>
            </div>
          ))}</div>
        ) : <EmptyState icon={<ArrowLeftRight size={36} />} title="No transactions yet" desc="Start adding income or expenses" />}
      </div>
      <div className="rounded-2xl p-8 flex items-center justify-between" style={{ background: "linear-gradient(135deg, #4C1D95, #1E3A8A)" }}>
        <div>
          <h3 className="text-white font-semibold text-lg">Financial Health Score</h3>
          <p className="text-purple-200/80 text-sm">Based on your spending and saving habits</p>
          <div className="text-6xl font-bold text-white mt-3">{healthScore}</div>
          <p className="text-purple-200 mt-1">{healthScore >= 80 ? "Excellent! Keep it up! 🎉" : healthScore >= 60 ? "Good progress! 💪" : "Keep tracking! 📊"}</p>
        </div>
        <div className="space-y-3">
          {[{ l: "Savings", v: Math.min(100, Math.round(savingsRate * 2)) }, { l: "Budget", v: monthlyIncome > 0 ? Math.min(100, Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 + 40)) : 0 }, { l: "Goals", v: goals.length > 0 ? Math.min(100, goals.length * 25) : 0 }].map((s, i) => (
            <div key={i} className="flex items-center gap-3"><div className="w-32 bg-white/20 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${s.v}%`, background: "linear-gradient(90deg, #A78BFA, #60A5FA)" }} /></div><span className="text-purple-100 text-sm">{s.l}: {s.v}%</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IncomePage({ incomes, onAdd, onDelete }) {
  const [search, setSearch] = useState(""); const [cat, setCat] = useState("All"); const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], category: "Part-Time Job", description: "", amount: "" });
  const filtered = incomes.filter((r) => (cat === "All" || r.category === cat) && r.description.toLowerCase().includes(search.toLowerCase()));
  const total = filtered.reduce((s, r) => s + r.amount, 0);
  const now = new Date(); const thisMonthIncome = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, i) => s + i.amount, 0);
  const topSource = incomes.reduce((map, i) => { map[i.category] = (map[i.category] || 0) + i.amount; return map; }, {}); const mainSource = Object.entries(topSource).sort((a, b) => b[1] - a[1])[0];
  const handleAdd = async () => { if (!form.description || !form.amount) return; await onAdd({ ...form, amount: parseFloat(form.amount) }); setModal(false); setForm({ date: new Date().toISOString().split("T")[0], category: "Part-Time Job", description: "", amount: "" }); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-white">Income Management</h1><p className="text-slate-400 text-sm">Track and manage your income sources</p></div><button onClick={() => setModal(true)} className="text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:opacity-90" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}><Plus size={16} /> Add Income</button></div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Income" value={`$${fmt(total)}`} subtitle="Based on filtered results" gradient="linear-gradient(135deg, #059669, #10B981)" icon={<DollarSign size={18} className="text-white/60" />} />
        <StatCard title="This Month" value={`$${fmt(thisMonthIncome)}`} icon={<Calendar size={18} />} />
        <StatCard title="Main Source" value={mainSource ? mainSource[0] : "—"} subtitle={mainSource ? `${pct(mainSource[1], total)}% of total` : ""} icon={<Wallet size={18} />} />
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white">Income History</h3><p className="text-xs text-slate-400 mb-4">View and filter your income records</p>
        <div className="flex gap-3 mb-4">
          <div className="flex items-center bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 flex-1"><Search size={14} className="text-purple-400/50 mr-2" /><input className="bg-transparent text-sm outline-none w-full text-slate-200 placeholder-slate-500" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 text-sm text-slate-300 outline-none" value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{incomeCategories.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-purple-500/15"><th className="text-left py-3 text-sm font-medium text-slate-400">Date</th><th className="text-left py-3 text-sm font-medium text-slate-400">Category</th><th className="text-left py-3 text-sm font-medium text-slate-400">Description</th><th className="text-right py-3 text-sm font-medium text-slate-400">Amount</th><th className="w-10"></th></tr></thead>
            <tbody>{filtered.map((r) => { const s = getCatStyle(r.category); return (
              <tr key={r.id} className="border-b border-purple-500/5 hover:bg-white/5"><td className="py-3 text-sm text-slate-400">{r.date}</td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{r.category}</span></td><td className="py-3 text-sm text-slate-300">{r.description}</td><td className="py-3 text-sm font-semibold text-emerald-400 text-right">+${fmt(r.amount)}</td><td className="py-3"><button onClick={() => onDelete(r.id)} className="text-red-400/50 hover:text-red-400"><Trash2 size={14} /></button></td></tr>
            );})}</tbody>
          </table>
        ) : <EmptyState icon={<TrendingUp size={36} />} title="No income records" desc="Click 'Add Income' to get started" />}
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="Add Income">
        <div className="space-y-4">
          <InputField label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <div><label className="text-sm font-medium text-slate-300 mb-1.5 block">Category</label><select className="w-full bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{incomeCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <InputField label="Description" placeholder="e.g. Monthly Salary" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <InputField label="Amount ($)" type="number" step="0.01" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <button onClick={handleAdd} className="w-full text-white py-2.5 rounded-lg font-semibold hover:opacity-90" style={{ background: "linear-gradient(135deg, #059669, #10B981)" }}>Add Income</button>
        </div>
      </Modal>
    </div>
  );
}

function ExpensesPage({ expenses, onAdd, onDelete }) {
  const [search, setSearch] = useState(""); const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], category: "Food & Beverage", description: "", amount: "" });
  const total = expenses.reduce((s, r) => s + r.amount, 0); const now = new Date();
  const thisMonthExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, e) => s + e.amount, 0);
  const byCat = expenses.reduce((m, e) => { m[e.category] = (m[e.category] || 0) + e.amount; return m; }, {}); const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const filtered = expenses.filter((r) => r.description.toLowerCase().includes(search.toLowerCase()));
  const handleAdd = async () => { if (!form.description || !form.amount) return; await onAdd({ ...form, amount: parseFloat(form.amount) }); setModal(false); setForm({ date: new Date().toISOString().split("T")[0], category: "Food & Beverage", description: "", amount: "" }); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-white">Expense Management</h1><p className="text-slate-400 text-sm">Track and control your spending</p></div><button onClick={() => setModal(true)} className="text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:opacity-90" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}><Plus size={16} /> Add Expense</button></div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Expenses" value={`$${fmt(total)}`} subtitle="All time" gradient="linear-gradient(135deg, #DC2626, #F43F5E)" icon={<AlertTriangle size={18} className="text-white/60" />} />
        <StatCard title="This Month" value={`$${fmt(thisMonthExp)}`} icon={<TrendingDown size={18} />} />
        <StatCard title="Top Category" value={topCat ? topCat[0] : "—"} subtitle={topCat ? `${pct(topCat[1], total)}% of total` : ""} icon={<Target size={18} />} />
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white">Expense History</h3><p className="text-xs text-slate-400 mb-4">View and filter your expense records</p>
        <div className="flex gap-3 mb-4"><div className="flex items-center bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 flex-1"><Search size={14} className="text-purple-400/50 mr-2" /><input className="bg-transparent text-sm outline-none w-full text-slate-200 placeholder-slate-500" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-purple-500/15"><th className="text-left py-3 text-sm font-medium text-slate-400">Date</th><th className="text-left py-3 text-sm font-medium text-slate-400">Category</th><th className="text-left py-3 text-sm font-medium text-slate-400">Description</th><th className="text-right py-3 text-sm font-medium text-slate-400">Amount</th><th className="w-10"></th></tr></thead>
            <tbody>{filtered.map((r) => { const s = getCatStyle(r.category); return (
              <tr key={r.id} className="border-b border-purple-500/5 hover:bg-white/5"><td className="py-3 text-sm text-slate-400">{r.date}</td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{r.category}</span></td><td className="py-3 text-sm text-slate-300">{r.description}</td><td className="py-3 text-sm font-semibold text-pink-400 text-right">-${fmt(r.amount)}</td><td className="py-3"><button onClick={() => onDelete(r.id)} className="text-red-400/50 hover:text-red-400"><Trash2 size={14} /></button></td></tr>
            );})}</tbody>
          </table>
        ) : <EmptyState icon={<TrendingDown size={36} />} title="No expenses yet" desc="Click 'Add Expense' to start tracking" />}
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="Add Expense">
        <div className="space-y-4">
          <InputField label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <div><label className="text-sm font-medium text-slate-300 mb-1.5 block">Category</label><select className="w-full bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{expenseCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <InputField label="Description" placeholder="e.g. Starbucks Coffee" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <InputField label="Amount ($)" type="number" step="0.01" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <button onClick={handleAdd} className="w-full text-white py-2.5 rounded-lg font-semibold hover:opacity-90" style={{ background: "linear-gradient(135deg, #DC2626, #F43F5E)" }}>Add Expense</button>
        </div>
      </Modal>
    </div>
  );
}

function BalancePage({ incomes, expenses }) {
  const now = new Date(); const thisMonth = now.getMonth(); const thisYear = now.getFullYear();
  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0); const totalExpense = expenses.reduce((s, e) => s + e.amount, 0); const balance = totalIncome - totalExpense;
  const mInc = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, i) => s + i.amount, 0);
  const mExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, e) => s + e.amount, 0);
  const netIncome = mInc - mExp;
  const chartData = useMemo(() => { const data = []; let runBal = 0; for (let i = 5; i >= 0; i--) { const m = new Date(thisYear, thisMonth - i, 1); const mi = incomes.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0); const me = expenses.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0); runBal += mi - me; data.push({ month: monthNames[m.getMonth()], income: mi, expense: me, net: mi - me, balance: runBal }); } return data; }, [incomes, expenses, thisMonth, thisYear]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Balance Monitoring</h1><p className="text-slate-400 text-sm -mt-4">Track your financial health and cash flow</p>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Current Balance" value={`$${fmt(balance)}`} gradient="linear-gradient(135deg, #4C1D95, #1E3A8A)" icon={<Wallet size={18} className="text-white/60" />} />
        <StatCard title="Net Income" value={`$${fmt(netIncome)}`} subtitle={<span className={netIncome >= 0 ? "text-emerald-400" : "text-pink-400"}>This month</span>} icon={<TrendingUp size={18} />} />
        <StatCard title="Monthly Growth" value={mInc > 0 ? `${pct(netIncome, mInc)}%` : "—"} icon={<DollarSign size={18} />} />
        <StatCard title="Savings Rate" value={mInc > 0 ? `${pct(netIncome, mInc)}%` : "—"} subtitle="of income saved" icon={<PiggyBank size={18} />} />
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white">Balance Trend</h3><p className="text-xs text-slate-400 mb-4">Your balance over the last 6 months</p>
        {chartData.some((d) => d.balance !== 0) ? (
          <ResponsiveContainer width="100%" height={300}><AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" /><XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94A3B8" }} /><YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} /><Tooltip formatter={(v) => `$${fmt(v)}`} /><Area type="monotone" dataKey="balance" stroke="#A78BFA" fill="rgba(167,139,250,0.15)" strokeWidth={2.5} /></AreaChart></ResponsiveContainer>
        ) : <EmptyState icon={<Wallet size={36} />} title="No data yet" desc="Add transactions to see your balance trend" />}
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white">Monthly Cash Flow</h3><p className="text-xs text-slate-400 mb-4">Income, expenses, and net</p>
        {chartData.some((d) => d.income > 0 || d.expense > 0) ? (
          <ResponsiveContainer width="100%" height={300}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" /><XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94A3B8" }} /><YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} /><Tooltip /><Legend wrapperStyle={{ color: "#94A3B8" }} /><Bar dataKey="income" fill="#818CF8" name="Income" radius={[4, 4, 0, 0]} /><Bar dataKey="expense" fill="#F472B6" name="Expense" radius={[4, 4, 0, 0]} /><Bar dataKey="net" fill="#34D399" name="Net" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        ) : <EmptyState icon={<BarChart3 size={36} />} title="No data yet" desc="Add transactions to see cash flow" />}
      </div>
    </div>
  );
}

function EvaluationPage({ incomes, expenses, goals }) {
  const now = new Date(); const tm = now.getMonth(); const ty = now.getFullYear();
  const mInc = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === tm && d.getFullYear() === ty; }).reduce((s, i) => s + i.amount, 0);
  const mExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === tm && d.getFullYear() === ty; }).reduce((s, e) => s + e.amount, 0);
  const savingsRate = mInc > 0 ? ((mInc - mExp) / mInc) * 100 : 0;
  const healthScore = Math.min(100, Math.round((savingsRate > 20 ? 30 : savingsRate * 1.5) + (mExp <= mInc ? 35 : 15) + (goals.length > 0 ? 20 : 0) + (incomes.length + expenses.length > 5 ? 15 : 5)));
  const radarData = [{ subject: "Savings", A: Math.min(100, savingsRate * 2) }, { subject: "Budget", A: mInc > 0 ? Math.min(100, ((mInc - mExp) / mInc) * 100 + 30) : 0 }, { subject: "Income", A: Math.min(100, incomes.length * 10 + 20) }, { subject: "Expenses", A: Math.min(100, mExp > 0 ? 100 - (mExp / (mInc || 1)) * 50 : 50) }, { subject: "Goals", A: goals.length > 0 ? Math.min(100, goals.length * 25) : 0 }];
  const recs = [];
  if (savingsRate > 20) recs.push({ icon: <CheckCircle size={24} className="text-emerald-400" />, title: "Great Savings!", desc: `You saved ${savingsRate.toFixed(1)}% of your income.`, bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.2)" });
  if (savingsRate < 10 && mInc > 0) recs.push({ icon: <AlertTriangle size={24} className="text-amber-400" />, title: "Low Savings Rate", desc: "Try to save at least 20% of your income.", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.2)" });
  if (mExp > mInc && mInc > 0) recs.push({ icon: <AlertTriangle size={24} className="text-pink-400" />, title: "Overspending Alert", desc: "Your expenses exceed your income!", bg: "rgba(244,114,182,0.1)", border: "rgba(244,114,182,0.2)" });
  if (goals.length === 0) recs.push({ icon: <Lightbulb size={24} className="text-yellow-400" />, title: "Set Financial Goals", desc: "Create savings goals to stay motivated.", bg: "rgba(250,204,21,0.1)", border: "rgba(250,204,21,0.2)" });
  if (recs.length === 0) recs.push({ icon: <Award size={24} className="text-purple-400" />, title: "You're Doing Great!", desc: "Keep up the excellent habits.", bg: "rgba(167,139,250,0.1)", border: "rgba(167,139,250,0.2)" });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl p-8 text-white" style={{ background: "linear-gradient(135deg, #4C1D95, #1E3A8A, #7C3AED)" }}>
        <div className="flex items-center gap-2 mb-1"><Sparkles size={20} /><h1 className="text-2xl font-bold">Monthly Financial Evaluation</h1></div>
        <p className="text-purple-200/80">Insights and recommendations for {monthNames[tm]} {ty}</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 glass-card rounded-xl p-5">
          <h3 className="font-semibold text-white">Financial Health Analysis</h3>
          <ResponsiveContainer width="100%" height={300}><RadarChart data={radarData}><PolarGrid stroke="rgba(139,92,246,0.2)" /><PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: "#94A3B8" }} /><PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748B" }} /><Tooltip /><Radar dataKey="A" stroke="#A78BFA" fill="rgba(167,139,250,0.25)" strokeWidth={2} /></RadarChart></ResponsiveContainer>
        </div>
        <div className="rounded-xl p-6 text-white flex flex-col justify-between" style={{ background: "linear-gradient(135deg, #4C1D95, #1E3A8A)" }}>
          <div><h3 className="font-semibold">Overall Score</h3><p className="text-sm text-purple-200/70">Your financial health rating</p></div>
          <div className="text-center"><div className="text-7xl font-bold">{healthScore}</div><span className="inline-block bg-white/10 backdrop-blur text-purple-200 text-sm font-semibold px-4 py-1 rounded-full mt-2 border border-white/20">{healthScore >= 80 ? "Excellent" : healthScore >= 60 ? "Good" : "Needs Work"}</span></div>
          <div><div className="w-full bg-white/20 rounded-full h-1.5"><div className="h-1.5 rounded-full" style={{ width: `${healthScore}%`, background: "linear-gradient(90deg, #A78BFA, #60A5FA)" }} /></div></div>
        </div>
      </div>
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1"><Sparkles size={18} className="text-purple-400" /><h3 className="font-semibold text-white">Recommendations</h3></div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          {recs.map((r, i) => (
            <div key={i} className="rounded-xl p-5" style={{ background: r.bg, border: `1px solid ${r.border}` }}><div className="flex items-start gap-3">{r.icon}<div><h4 className="font-semibold text-white text-sm">{r.title}</h4><p className="text-xs text-slate-400 mt-1">{r.desc}</p></div></div></div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Monthly Savings" value={`$${fmt(Math.max(0, mInc - mExp))}`} icon={<TrendingUp size={18} />} />
        <StatCard title="Savings Rate" value={`${savingsRate.toFixed(1)}%`} icon={<Target size={18} />} />
        <StatCard title="Health Score" value={healthScore} icon={<Award size={18} />} />
      </div>
    </div>
  );
}

function TransactionsPage({ incomes, expenses, initialSearch = "", onClearSearch }) {
  const [search, setSearch] = useState(initialSearch); const [typeFilter, setTypeFilter] = useState("All Types");
  useEffect(() => { if (initialSearch) setSearch(initialSearch); }, [initialSearch]);
  useEffect(() => { return () => { if (onClearSearch) onClearSearch(); }; }, []);
  const all = useMemo(() => [...incomes.map((i) => ({ ...i, type: "income" })), ...expenses.map((e) => ({ ...e, type: "expense" }))].sort((a, b) => new Date(b.date) - new Date(a.date)), [incomes, expenses]);
  const filtered = all.filter((t) => { if (typeFilter === "Income" && t.type !== "income") return false; if (typeFilter === "Expense" && t.type !== "expense") return false; if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false; return true; });
  const totalInc = filtered.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExp = filtered.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Transaction History</h1><p className="text-slate-400 text-sm -mt-4">Complete record of all your financial transactions</p>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Income" value={`+$${fmt(totalInc)}`} subtitle={`${filtered.filter((t) => t.type === "income").length} transactions`} icon={<TrendingUp size={18} />} />
        <StatCard title="Total Expenses" value={`-$${fmt(totalExp)}`} subtitle={`${filtered.filter((t) => t.type === "expense").length} transactions`} icon={<TrendingDown size={18} />} />
        <StatCard title="Net Amount" value={`$${fmt(totalInc - totalExp)}`} subtitle={`${filtered.length} total`} icon={<DollarSign size={18} />} />
      </div>
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-white">All Transactions</h3>
        <div className="flex gap-3 mb-4 mt-3">
          <div className="flex items-center bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 w-64"><Search size={14} className="text-purple-400/50 mr-2" /><input className="bg-transparent text-sm outline-none w-full text-slate-200 placeholder-slate-500" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="bg-slate-800/50 border border-purple-500/15 rounded-lg px-3 py-2 text-sm text-slate-300 outline-none" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option>All Types</option><option>Income</option><option>Expense</option></select>
        </div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-purple-500/15"><th className="text-left py-3 text-sm font-medium text-slate-400">Date</th><th className="text-left py-3 text-sm font-medium text-slate-400">Type</th><th className="text-left py-3 text-sm font-medium text-slate-400">Category</th><th className="text-left py-3 text-sm font-medium text-slate-400">Description</th><th className="text-right py-3 text-sm font-medium text-slate-400">Amount</th></tr></thead>
            <tbody>{filtered.map((t, i) => { const s = getCatStyle(t.category); return (
              <tr key={i} className="border-b border-purple-500/5 hover:bg-white/5"><td className="py-3 text-sm text-slate-400">{t.date}</td><td className="py-3"><span className={`text-xs font-medium px-2.5 py-1 rounded-full ${t.type === "income" ? "bg-emerald-500/15 text-emerald-400" : "bg-pink-500/15 text-pink-400"}`}>{t.type}</span></td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{t.category}</span></td><td className="py-3 text-sm text-slate-300">{t.description}</td><td className={`py-3 text-sm font-semibold text-right ${t.type === "income" ? "text-emerald-400" : "text-pink-400"}`}>{t.type === "income" ? "+" : "-"}${fmt(t.amount)}</td></tr>
            );})}</tbody>
          </table>
        ) : <EmptyState icon={<ArrowLeftRight size={36} />} title="No transactions yet" desc="Add income or expenses to see them here" />}
      </div>
    </div>
  );
}

function GoalsPage({ goals, onAdd, onDelete }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: "", category: "Education", target: "", current: "", deadline: "" });
  const totalTarget = goals.reduce((s, g) => s + g.target, 0); const totalCurrent = goals.reduce((s, g) => s + g.current, 0);
  const overallPct = totalTarget > 0 ? ((totalCurrent / totalTarget) * 100).toFixed(1) : "0.0";
  const goalGradients = ["linear-gradient(135deg, #818CF8, #6366F1)", "linear-gradient(135deg, #34D399, #10B981)", "linear-gradient(135deg, #A78BFA, #7C3AED)", "linear-gradient(135deg, #FB923C, #F97316)", "linear-gradient(135deg, #F472B6, #EC4899)", "linear-gradient(135deg, #60A5FA, #3B82F6)"];
  const handleAdd = async () => { if (!form.name || !form.target || !form.deadline) return; await onAdd({ ...form, target: parseFloat(form.target), current: parseFloat(form.current || 0) }); setModal(false); setForm({ name: "", category: "Education", target: "", current: "", deadline: "" }); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-white">Financial Goals</h1><p className="text-slate-400 text-sm">Set and track your savings goals</p></div><button onClick={() => setModal(true)} className="text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:opacity-90" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}><Plus size={16} /> Create Goal</button></div>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Total Goals" value={goals.length} subtitle="Active goals" gradient="linear-gradient(135deg, #4C1D95, #1E3A8A)" icon={<Target size={18} className="text-white/60" />} />
        <StatCard title="Target Amount" value={`$${fmt(totalTarget)}`} subtitle="Total to save" icon={<DollarSign size={18} />} />
        <StatCard title="Current Savings" value={`$${fmt(totalCurrent)}`} subtitle={<span className="text-emerald-400">{overallPct}% of target</span>} icon={<TrendingUp size={18} />} />
        <StatCard title="Completed" value={goals.filter((g) => g.current >= g.target).length} subtitle="Goals achieved" icon={<Award size={18} />} />
      </div>
      {goals.length > 0 && (
        <div className="rounded-2xl p-6 text-white" style={{ background: "linear-gradient(135deg, #4C1D95, #1E3A8A, #7C3AED)" }}>
          <h3 className="font-semibold">Overall Progress</h3><p className="text-sm text-purple-200/70">Total progress towards all your financial goals</p>
          <div className="flex items-center justify-between mt-4"><span className="text-sm">${fmt(totalCurrent)} / ${fmt(totalTarget)}</span><span className="text-3xl font-bold">{overallPct}%</span></div>
          <div className="w-full bg-white/20 rounded-full h-3 mt-2"><div className="h-3 rounded-full" style={{ width: `${overallPct}%`, background: "linear-gradient(90deg, #A78BFA, #60A5FA)" }} /></div>
          <p className="text-sm text-purple-200/70 mt-2">${fmt(totalTarget - totalCurrent)} remaining</p>
        </div>
      )}
      {goals.length > 0 ? (
        <div className="grid grid-cols-2 gap-4">
          {goals.map((g, i) => { const goalPct = ((g.current / g.target) * 100).toFixed(1); const remaining = g.target - g.current; const deadline = new Date(g.deadline); const months = Math.max(1, Math.ceil((deadline - new Date()) / (1000 * 60 * 60 * 24 * 30))); const monthly = (remaining / months).toFixed(2); const grad = goalGradients[i % goalGradients.length]; return (
            <div key={g.id} className="glass-card rounded-xl overflow-hidden">
              <div className="h-1.5" style={{ background: grad }} />
              <div className="p-5">
                <div className="flex items-center justify-between mb-1"><h4 className="font-semibold text-white">{g.name}</h4><button onClick={() => onDelete(g.id)} className="text-red-400/50 hover:text-red-400"><Trash2 size={16} /></button></div>
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(139,92,246,0.15)", color: "#C4B5FD" }}>{g.category}</span>
                <div className="mt-4"><div className="flex justify-between text-sm mb-1"><span className="text-slate-400">Progress</span><span className="font-semibold text-white">{goalPct}%</span></div><div className="w-full bg-purple-900/30 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${Math.min(100, goalPct)}%`, background: grad }} /></div><div className="flex justify-between text-xs text-slate-500 mt-1"><span>${fmt(g.current)}</span><span>${fmt(g.target)}</span></div></div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="flex items-center gap-2"><DollarSign size={14} className="text-purple-400/50" /><div><div className="text-xs text-slate-500">Remaining</div><div className="text-sm font-semibold text-slate-200">${fmt(remaining)}</div></div></div>
                  <div className="flex items-center gap-2"><Calendar size={14} className="text-purple-400/50" /><div><div className="text-xs text-slate-500">Deadline</div><div className="text-sm font-semibold text-slate-200">{g.deadline}</div></div></div>
                </div>
                <div className="mt-3 rounded-lg p-3" style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.15)" }}><div className="text-xs text-slate-400">Monthly savings needed:</div><div className="text-base font-bold text-purple-300">${monthly}/month</div></div>
              </div>
            </div>
          );})}
        </div>
      ) : <EmptyState icon={<Target size={48} />} title="No goals yet" desc="Click 'Create Goal' to set your first savings goal" />}
      <Modal open={modal} onClose={() => setModal(false)} title="Create Goal">
        <div className="space-y-4">
          <InputField label="Goal Name" placeholder="e.g. New Laptop" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div><label className="text-sm font-medium text-slate-300 mb-1.5 block">Category</label><select className="w-full bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{goalCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <InputField label="Target Amount ($)" type="number" step="0.01" placeholder="1500.00" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
          <InputField label="Current Savings ($)" type="number" step="0.01" placeholder="0.00" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
          <InputField label="Deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          <button onClick={handleAdd} className="w-full text-white py-2.5 rounded-lg font-semibold hover:opacity-90" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>Create Goal</button>
        </div>
      </Modal>
    </div>
  );
}

function ProfilePage({ user, profile, onSave }) {
  const [form, setForm] = useState(profile);
  useEffect(() => { setForm(profile); }, [profile]);
  const [saving, setSaving] = useState(false);
  const [ratingMsg, setRatingMsg] = useState("");
  const handleSave = async () => { setSaving(true); await onSave(form); setSaving(false); };
  const initials = form.fullName ? form.fullName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "U";

  const handleRating = async (val) => {
    const oldRating = form.rating || 0;
    setForm({ ...form, rating: val });
    await onSave({ ...form, rating: val });
    // Update global stats
    try {
      if (oldRating === 0) {
        // New rating
        await updateDoc(doc(db, "stats", "global"), { ratingCount: increment(1), ratingSum: increment(val) });
      } else {
        // Update existing rating
        await updateDoc(doc(db, "stats", "global"), { ratingSum: increment(val - oldRating) });
      }
      setRatingMsg("Thanks for rating! ⭐");
      setTimeout(() => setRatingMsg(""), 3000);
    } catch {
      try { await setDoc(doc(db, "stats", "global"), { userCount: 1, ratingCount: 1, ratingSum: val, totalSaved: 0 }); } catch {}
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Profile & Settings</h1><p className="text-slate-400 text-sm -mt-4">Manage your account settings and preferences</p>
      <div className="glass-card rounded-xl p-6">
        <h3 className="font-semibold text-white">Personal Information</h3><p className="text-xs text-slate-400 mb-6">Update your personal details</p>
        <div className="flex items-center gap-5 mb-8">
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>{initials}</div>
        </div>
        <div className="grid grid-cols-2 gap-5">
          {[{ k: "fullName", label: "Full Name", icon: <User size={16} className="text-purple-400/50" /> },
            { k: "email", label: "Email Address", icon: <Mail size={16} className="text-purple-400/50" />, disabled: true },
            { k: "phone", label: "Phone Number" },
            { k: "university", label: "University", icon: <GraduationCap size={16} className="text-purple-400/50" /> },
            { k: "major", label: "Major" },
            { k: "academicYear", label: "Academic Year" },
          ].map((f) => (
            <div key={f.k}><label className="text-sm font-medium text-slate-300 mb-1.5 block">{f.label}</label>
              <div className="flex items-center bg-slate-800/50 border border-purple-500/20 rounded-lg px-3 py-2.5">{f.icon && <span className="mr-2">{f.icon}</span>}<input className="bg-transparent outline-none text-sm flex-1 text-slate-200 disabled:text-slate-500" value={form[f.k] || ""} disabled={f.disabled} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} /></div>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-6"><button onClick={handleSave} disabled={saving} className="text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-60" style={{ background: "linear-gradient(135deg, #7C3AED, #3B82F6)" }}>{saving ? <Loader2 size={16} className="animate-spin" /> : "💾"} Save Changes</button></div>
      </div>
      <div className="glass-card rounded-xl p-6">
        <h3 className="font-semibold text-white">Rate This App</h3>
        <p className="text-xs text-slate-400 mb-4">How would you rate your experience with Student Finance Tracker?</p>
        <div className="flex items-center gap-4">
          <StarRating value={form.rating || 0} onChange={handleRating} />
          {form.rating > 0 && <span className="text-sm text-purple-300">{form.rating}/5</span>}
          {ratingMsg && <span className="text-sm text-yellow-400 animate-pulse">{ratingMsg}</span>}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null); const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [incomes, setIncomes] = useState([]); const [expenses, setExpenses] = useState([]);
  const [goals, setGoals] = useState([]);
  const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", university: "", major: "", academicYear: "" });

  useEffect(() => { const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); }); return unsub; }, []);

  useEffect(() => {
    if (!user) { setIncomes([]); setExpenses([]); setGoals([]); return; }
    const uid = user.uid; const unsubs = [];
    unsubs.push(onSnapshot(query(collection(db, "users", uid, "incomes"), orderBy("date", "desc")), (snap) => { setIncomes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
    unsubs.push(onSnapshot(query(collection(db, "users", uid, "expenses"), orderBy("date", "desc")), (snap) => { setExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
    unsubs.push(onSnapshot(collection(db, "users", uid, "goals"), (snap) => { setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
    getDoc(doc(db, "users", uid, "data", "profile")).then((snap) => { if (snap.exists()) setProfile(snap.data()); else setProfile({ fullName: user.displayName || "", email: user.email || "", phone: "", university: "", major: "", academicYear: "" }); });
    return () => unsubs.forEach((u) => u());
  }, [user]);

  const addIncome = (data) => addDoc(collection(db, "users", user.uid, "incomes"), data);
  const deleteIncome = (id) => deleteDoc(doc(db, "users", user.uid, "incomes", id));
  const addExpense = (data) => addDoc(collection(db, "users", user.uid, "expenses"), data);
  const deleteExpense = (id) => deleteDoc(doc(db, "users", user.uid, "expenses", id));
  const addGoal = (data) => addDoc(collection(db, "users", user.uid, "goals"), data);
  const deleteGoal = (id) => deleteDoc(doc(db, "users", user.uid, "goals", id));
  const saveProfile = (data) => setDoc(doc(db, "users", user.uid, "data", "profile"), data);
  const handleLogout = () => signOut(auth);
  const handleSearch = (q) => { setGlobalSearch(q); setActivePage("transactions"); };

  if (loading) return <div className="min-h-screen flex items-center justify-center" style={{ background: "#050510" }}><div className="stars-bg" /><div className="stars-bright" /><Loader2 size={32} className="animate-spin text-purple-400 relative z-10" /></div>;
  if (!user) return <AuthPage />;

  const pages = {
    dashboard: () => <DashboardPage incomes={incomes} expenses={expenses} goals={goals} />,
    income: () => <IncomePage incomes={incomes} onAdd={addIncome} onDelete={deleteIncome} />,
    expenses: () => <ExpensesPage expenses={expenses} onAdd={addExpense} onDelete={deleteExpense} />,
    balance: () => <BalancePage incomes={incomes} expenses={expenses} />,
    evaluation: () => <EvaluationPage incomes={incomes} expenses={expenses} goals={goals} />,
    transactions: () => <TransactionsPage incomes={incomes} expenses={expenses} initialSearch={globalSearch} onClearSearch={() => setGlobalSearch("")} />,
    goals: () => <GoalsPage goals={goals} onAdd={addGoal} onDelete={deleteGoal} />,
    profile: () => <ProfilePage user={user} profile={profile} onSave={saveProfile} />,
  };
  const Page = pages[activePage];

  /* Constellation SVG lines */
  const constellationSVG = `<svg viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
    <line x1="150" y1="120" x2="220" y2="180" stroke="rgba(167,139,250,0.3)" stroke-width="0.5"/>
    <line x1="220" y1="180" x2="310" y2="150" stroke="rgba(167,139,250,0.3)" stroke-width="0.5"/>
    <line x1="310" y1="150" x2="380" y2="210" stroke="rgba(167,139,250,0.3)" stroke-width="0.5"/>
    <line x1="380" y1="210" x2="340" y2="280" stroke="rgba(167,139,250,0.25)" stroke-width="0.5"/>
    <line x1="800" y1="80" x2="870" y2="130" stroke="rgba(129,140,248,0.3)" stroke-width="0.5"/>
    <line x1="870" y1="130" x2="920" y2="90" stroke="rgba(129,140,248,0.3)" stroke-width="0.5"/>
    <line x1="920" y1="90" x2="980" y2="140" stroke="rgba(129,140,248,0.25)" stroke-width="0.5"/>
    <line x1="1400" y1="300" x2="1470" y2="260" stroke="rgba(192,132,252,0.3)" stroke-width="0.5"/>
    <line x1="1470" y1="260" x2="1550" y2="310" stroke="rgba(192,132,252,0.3)" stroke-width="0.5"/>
    <line x1="1550" y1="310" x2="1520" y2="380" stroke="rgba(192,132,252,0.25)" stroke-width="0.5"/>
    <line x1="1520" y1="380" x2="1400" y2="300" stroke="rgba(192,132,252,0.2)" stroke-width="0.5"/>
    <line x1="600" y1="700" x2="680" y2="660" stroke="rgba(96,165,250,0.3)" stroke-width="0.5"/>
    <line x1="680" y1="660" x2="750" y2="720" stroke="rgba(96,165,250,0.3)" stroke-width="0.5"/>
    <line x1="750" y1="720" x2="700" y2="780" stroke="rgba(96,165,250,0.25)" stroke-width="0.5"/>
    <line x1="1100" y1="500" x2="1180" y2="470" stroke="rgba(167,139,250,0.3)" stroke-width="0.5"/>
    <line x1="1180" y1="470" x2="1250" y2="520" stroke="rgba(167,139,250,0.25)" stroke-width="0.5"/>
    <line x1="1250" y1="520" x2="1200" y2="580" stroke="rgba(167,139,250,0.2)" stroke-width="0.5"/>
    <line x1="300" y1="500" x2="380" y2="460" stroke="rgba(129,140,248,0.25)" stroke-width="0.5"/>
    <line x1="380" y1="460" x2="420" y2="530" stroke="rgba(129,140,248,0.25)" stroke-width="0.5"/>
    <circle cx="150" cy="120" r="2" fill="rgba(255,255,255,0.6)"/>
    <circle cx="220" cy="180" r="1.5" fill="rgba(255,255,255,0.5)"/>
    <circle cx="310" cy="150" r="2" fill="rgba(255,255,255,0.7)"/>
    <circle cx="380" cy="210" r="1.5" fill="rgba(255,255,255,0.5)"/>
    <circle cx="340" cy="280" r="1.5" fill="rgba(255,255,255,0.4)"/>
    <circle cx="800" cy="80" r="2" fill="rgba(255,255,255,0.6)"/>
    <circle cx="870" cy="130" r="1.5" fill="rgba(255,255,255,0.5)"/>
    <circle cx="920" cy="90" r="2" fill="rgba(255,255,255,0.7)"/>
    <circle cx="980" cy="140" r="1.5" fill="rgba(255,255,255,0.5)"/>
    <circle cx="1400" cy="300" r="2" fill="rgba(255,255,255,0.6)"/>
    <circle cx="1470" cy="260" r="2.5" fill="rgba(255,255,255,0.8)"/>
    <circle cx="1550" cy="310" r="1.5" fill="rgba(255,255,255,0.5)"/>
    <circle cx="1520" cy="380" r="2" fill="rgba(255,255,255,0.6)"/>
  </svg>`;

  return (
    <div className="min-h-screen relative" style={{ background: "#050510" }}>
      <div className="milky-way" />
      <div className="stars-bg" />
      <div className="stars-bright" />
      <div className="constellations" dangerouslySetInnerHTML={{ __html: constellationSVG }} />
      <div className="nebula-glow" />
      <Sidebar active={activePage} setActive={setActivePage} />
      <div className="ml-64 relative z-10"><TopBar user={user} onLogout={handleLogout} onSearch={handleSearch} /><main className="p-6"><Page /></main></div>
    </div>
  );
}