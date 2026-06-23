import { useState, useEffect, useMemo, useCallback } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import {
  Search, Bell, LayoutDashboard, TrendingUp, TrendingDown, Wallet, BarChart3,
  ArrowLeftRight, Target, User, Plus, LogIn, Mail, Lock, Eye, EyeOff,
  GraduationCap, FileText, Download, Trash2, Calendar, DollarSign, Sparkles,
  CheckCircle, AlertTriangle, Lightbulb, Award, PiggyBank, Filter, X, Loader2,
} from "lucide-react";
import { auth, db, googleProvider } from "./firebase";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signOut, onAuthStateChanged, updateProfile,
} from "firebase/auth";
import {
  collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy, setDoc, getDoc,
} from "firebase/firestore";

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => (b === 0 ? 0 : ((a / b) * 100).toFixed(1));
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const catColors = {
  "Part-Time Job": { bg: "#DCFCE7", text: "#16A34A" },
  Scholarship: { bg: "#DBEAFE", text: "#2563EB" },
  Allowance: { bg: "#FEF3C7", text: "#D97706" },
  Freelance: { bg: "#FFE4E6", text: "#E11D48" },
  Other: { bg: "#F3F4F6", text: "#6B7280" },
  "Food & Beverage": { bg: "#FFE4E6", text: "#E11D48" },
  Transportation: { bg: "#FEF3C7", text: "#D97706" },
  Education: { bg: "#DBEAFE", text: "#2563EB" },
  Shopping: { bg: "#DCFCE7", text: "#16A34A" },
  Entertainment: { bg: "#FDE68A", text: "#92400E" },
  Bills: { bg: "#E0E7FF", text: "#4338CA" },
  Travel: { bg: "#CCFBF1", text: "#0D9488" },
  Savings: { bg: "#F3E8FF", text: "#7C3AED" },
  Electronics: { bg: "#FED7AA", text: "#C2410C" },
};
const getCatStyle = (c) => catColors[c] || { bg: "#F3F4F6", text: "#6B7280" };
const pieColors = ["#3B82F6", "#F97316", "#EC4899", "#8B5CF6", "#10B981", "#6366F1", "#EF4444", "#14B8A6"];

const incomeCategories = ["Part-Time Job", "Scholarship", "Allowance", "Freelance", "Other"];
const expenseCategories = ["Food & Beverage", "Transportation", "Education", "Entertainment", "Shopping", "Bills", "Other"];
const goalCategories = ["Education", "Travel", "Savings", "Electronics", "Other"];

// ─── REUSABLE UI ─────────────────────────────────────────────────────────────
function StatCard({ title, value, subtitle, icon, gradient }) {
  return (
    <div className={`rounded-xl p-5 ${gradient ? "" : "bg-white border border-gray-100 shadow-sm"}`} style={gradient ? { background: gradient } : {}}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-sm font-medium ${gradient ? "text-white/90" : "text-gray-500"}`}>{title}</span>
        {icon && <span className={gradient ? "text-white/60" : "text-gray-400"}>{icon}</span>}
      </div>
      <div className={`text-2xl font-bold ${gradient ? "text-white" : "text-gray-900"}`}>{value}</div>
      {subtitle && <div className={`text-xs mt-1 ${gradient ? "text-white/70" : ""}`}>{subtitle}</div>}
    </div>
  );
}

function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, desc }) {
  return (
    <div className="text-center py-16 text-gray-400">
      <div className="flex justify-center mb-3">{icon}</div>
      <div className="font-medium text-gray-500">{title}</div>
      <div className="text-sm mt-1">{desc}</div>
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
    <aside className="w-64 min-h-screen bg-white border-r border-gray-100 flex flex-col fixed left-0 top-0 z-30">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-50">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center"><GraduationCap size={22} className="text-white" /></div>
        <div><div className="font-bold text-gray-900 text-base leading-tight">Finance Tracker</div><div className="text-xs text-blue-500">Student Edition</div></div>
      </div>
      <nav className="flex-1 py-3 px-3 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button key={item.id} onClick={() => setActive(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive ? "bg-blue-50 text-blue-600" : "text-gray-600 hover:bg-gray-50"}`}>
              <Icon size={18} /><span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="mx-4 mb-4 p-3 bg-gray-50 rounded-xl">
        <div className="text-sm font-semibold text-gray-800">Student Plan</div>
        <div className="text-xs text-gray-500 mb-2">Free Forever</div>
        <div className="w-full bg-gray-200 rounded-full h-1.5"><div className="bg-green-500 h-1.5 rounded-full" style={{ width: "60%" }} /></div>
      </div>
    </aside>
  );
}

function TopBar({ user, onLogout }) {
  const initials = user?.displayName ? user.displayName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "U";
  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-20">
      <div className="flex items-center bg-gray-50 rounded-lg px-3 py-2 w-96"><Search size={16} className="text-gray-400 mr-2" /><input className="bg-transparent text-sm outline-none w-full" placeholder="Search transactions, categories..." /></div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">{initials}</div>
          <div className="text-right">
            <div className="text-sm font-semibold text-gray-800">{user?.displayName || "Student"}</div>
            <div className="text-xs text-gray-500">{user?.email}</div>
          </div>
        </div>
        <button onClick={onLogout} className="text-xs text-red-500 hover:underline ml-2">Logout</button>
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

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        // Create default profile in Firestore
        await setDoc(doc(db, "users", cred.user.uid, "data", "profile"), {
          fullName: name, email, phone: "", university: "", major: "", academicYear: "",
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e) {
      const msgs = {
        "auth/email-already-in-use": "Email sudah terdaftar",
        "auth/weak-password": "Password minimal 6 karakter",
        "auth/invalid-email": "Format email salah",
        "auth/invalid-credential": "Email atau password salah",
      };
      setError(msgs[e.code] || e.message);
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError("");
    try { await signInWithPopup(auth, googleProvider); } catch (e) { setError(e.message); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-8">
      <div className="flex bg-white rounded-2xl shadow-xl overflow-hidden max-w-4xl w-full">
        <div className="w-1/2 bg-gradient-to-b from-blue-50 to-white p-12 flex flex-col items-center justify-center">
          <div className="w-24 h-24 bg-blue-600 rounded-2xl flex items-center justify-center mb-6"><GraduationCap size={48} className="text-white" /></div>
          <h1 className="text-2xl font-bold text-blue-600 mb-3">Student Finance Tracker</h1>
          <p className="text-gray-500 text-center text-sm mb-8">Take control of your finances with smart budgeting tools designed specifically for university students</p>
          <div className="flex gap-6">
            <div className="text-center"><div className="text-xl font-bold text-blue-600">500+</div><div className="text-xs text-gray-500">Students</div></div>
            <div className="text-center"><div className="text-xl font-bold text-green-600">$2M+</div><div className="text-xs text-gray-500">Saved</div></div>
            <div className="text-center"><div className="text-xl font-bold text-yellow-500">4.9★</div><div className="text-xs text-gray-500">Rating</div></div>
          </div>
        </div>
        <div className="w-1/2 p-12 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">{mode === "login" ? "Welcome Back!" : "Create Account"}</h2>
          <p className="text-gray-500 text-sm mb-6">{mode === "login" ? "Sign in to your account to continue" : "Register a new account to get started"}</p>
          {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}
          {mode === "register" && (<><label className="text-sm font-medium text-gray-700 mb-1.5">Full Name</label><div className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5 mb-4"><User size={16} className="text-gray-400 mr-2" /><input className="outline-none text-sm flex-1" placeholder="John Student" value={name} onChange={(e) => setName(e.target.value)} /></div></>)}
          <label className="text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
          <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5 mb-4"><Mail size={16} className="text-gray-400 mr-2" /><input className="outline-none text-sm flex-1" placeholder="student@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <label className="text-sm font-medium text-gray-700 mb-1.5">Password</label>
          <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5 mb-4">
            <Lock size={16} className="text-gray-400 mr-2" />
            <input className="outline-none text-sm flex-1" type={showPw ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSubmit()} />
            <button onClick={() => setShowPw(!showPw)} className="text-gray-400">{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <button onClick={handleSubmit} disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {loading && <Loader2 size={16} className="animate-spin" />} {mode === "login" ? "Sign In" : "Create Account"}
          </button>
          <div className="flex items-center my-5"><div className="flex-1 h-px bg-gray-200" /><span className="px-3 text-xs text-gray-400">OR CONTINUE WITH</span><div className="flex-1 h-px bg-gray-200" /></div>
          <button onClick={handleGoogle} className="w-full border border-gray-200 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
            Sign in with Google
          </button>
          <p className="text-center text-sm text-gray-500 mt-5">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button className="text-blue-600 hover:underline font-medium" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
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
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const monthlyIncome = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, i) => s + i.amount, 0);
  const monthlyExpense = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, e) => s + e.amount, 0);
  const totalBalance = incomes.reduce((s, i) => s + i.amount, 0) - expenses.reduce((s, e) => s + e.amount, 0);
  const savingsRate = monthlyIncome > 0 ? (((monthlyIncome - monthlyExpense) / monthlyIncome) * 100).toFixed(1) : "0.0";

  // Last 6 months chart data
  const chartData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const m = new Date(thisYear, thisMonth - i, 1);
      const mInc = incomes.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0);
      const mExp = expenses.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0);
      data.push({ month: monthNames[m.getMonth()], income: mInc, expense: mExp });
    }
    return data;
  }, [incomes, expenses, thisMonth, thisYear]);

  // Spending by category (this month)
  const spendingByCat = useMemo(() => {
    const map = {};
    expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; })
      .forEach((e) => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).map(([name, value], i) => ({ name, value, color: pieColors[i % pieColors.length] }));
  }, [expenses, thisMonth, thisYear]);

  // Recent transactions (last 5)
  const recent = useMemo(() => {
    const all = [
      ...incomes.map((i) => ({ ...i, type: "income" })),
      ...expenses.map((e) => ({ ...e, type: "expense" })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    return all;
  }, [incomes, expenses]);

  const healthScore = Math.min(100, Math.round(
    (savingsRate > 20 ? 30 : savingsRate * 1.5) +
    (monthlyExpense <= monthlyIncome ? 35 : 15) +
    (goals.length > 0 ? 20 : 0) +
    (incomes.length + expenses.length > 5 ? 15 : 5)
  ));

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-8 text-white">
        <h1 className="text-2xl font-bold">Welcome back! 👋</h1>
        <p className="text-blue-100 mt-1">Here's your financial overview for {monthNames[thisMonth]} {thisYear}</p>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Total Balance" value={`$${fmt(totalBalance)}`} icon={<Wallet size={18} />} />
        <StatCard title="Monthly Income" value={`$${fmt(monthlyIncome)}`} icon={<TrendingUp size={18} />} />
        <StatCard title="Monthly Expenses" value={`$${fmt(monthlyExpense)}`} icon={<TrendingDown size={18} />} />
        <StatCard title="Savings Rate" value={`${savingsRate}%`} icon={<PiggyBank size={18} />} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900">Income vs Expenses</h3>
          <p className="text-xs text-gray-500 mb-4">Your financial trend over the last 6 months</p>
          {chartData.some((d) => d.income > 0 || d.expense > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 13 }} /><Area type="monotone" dataKey="income" stroke="#3B82F6" fill="#3B82F620" strokeWidth={2} /><Area type="monotone" dataKey="expense" stroke="#EF4444" fill="#EF444420" strokeWidth={2} /></AreaChart>
            </ResponsiveContainer>
          ) : <EmptyState icon={<BarChart3 size={40} />} title="No data yet" desc="Add income and expenses to see your chart" />}
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900">Spending Categories</h3>
          <p className="text-xs text-gray-500 mb-2">This month breakdown</p>
          {spendingByCat.length > 0 ? (<>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={spendingByCat} cx="50%" cy="50%" innerRadius={45} outerRadius={80} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false}>{spendingByCat.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip formatter={(v) => `$${fmt(v)}`} contentStyle={{ borderRadius: 8, fontSize: 12 }} /></PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-2">{spendingByCat.map((c, i) => <div key={i} className="flex items-center gap-2 text-xs"><span className="w-2 h-2 rounded-full" style={{ background: c.color }} /><span className="text-gray-600">{c.name}</span><span className="ml-auto font-medium">${fmt(c.value)}</span></div>)}</div>
          </>) : <EmptyState icon={<PiggyBank size={36} />} title="No expenses yet" desc="Add expenses to see breakdown" />}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Recent Transactions</h3>
        {recent.length > 0 ? (
          <div className="space-y-3">{recent.map((t, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div><div className="text-sm font-medium text-gray-800">{t.description}</div><div className="text-xs text-gray-500">{t.category}</div></div>
              <div className="text-right"><div className={`text-sm font-semibold ${t.type === "income" ? "text-green-600" : "text-red-500"}`}>{t.type === "income" ? "+" : "-"}${fmt(t.amount)}</div><div className="text-xs text-gray-400">{t.date}</div></div>
            </div>
          ))}</div>
        ) : <EmptyState icon={<ArrowLeftRight size={36} />} title="No transactions yet" desc="Start adding income or expenses" />}
      </div>
      <div className="bg-gradient-to-r from-green-500 to-teal-400 rounded-2xl p-8 flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold text-lg">Financial Health Score</h3>
          <p className="text-white/80 text-sm">Based on your spending and saving habits</p>
          <div className="text-6xl font-bold text-white mt-3">{healthScore}</div>
          <p className="text-white/90 mt-1">{healthScore >= 80 ? "Excellent! Keep it up! 🎉" : healthScore >= 60 ? "Good progress! 💪" : "Keep tracking! 📊"}</p>
        </div>
        <div className="space-y-3">
          {[{ l: "Savings", v: Math.min(100, Math.round(savingsRate * 2)) }, { l: "Budget", v: monthlyIncome > 0 ? Math.min(100, Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 + 40)) : 0 }, { l: "Goals", v: goals.length > 0 ? Math.min(100, goals.length * 25) : 0 }].map((s, i) => (
            <div key={i} className="flex items-center gap-3"><div className="w-32 bg-white/30 rounded-full h-2"><div className="bg-white h-2 rounded-full" style={{ width: `${s.v}%` }} /></div><span className="text-white text-sm">{s.l}: {s.v}%</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IncomePage({ incomes, onAdd, onDelete }) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("All");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], category: "Part-Time Job", description: "", amount: "" });

  const filtered = incomes.filter((r) => (cat === "All" || r.category === cat) && r.description.toLowerCase().includes(search.toLowerCase()));
  const total = filtered.reduce((s, r) => s + r.amount, 0);

  const now = new Date();
  const thisMonthIncome = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, i) => s + i.amount, 0);
  const topSource = incomes.reduce((map, i) => { map[i.category] = (map[i.category] || 0) + i.amount; return map; }, {});
  const mainSource = Object.entries(topSource).sort((a, b) => b[1] - a[1])[0];

  const handleAdd = async () => {
    if (!form.description || !form.amount) return;
    await onAdd({ ...form, amount: parseFloat(form.amount) });
    setModal(false);
    setForm({ date: new Date().toISOString().split("T")[0], category: "Part-Time Job", description: "", amount: "" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900">Income Management</h1><p className="text-gray-500 text-sm">Track and manage your income sources</p></div><button onClick={() => setModal(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-700"><Plus size={16} /> Add Income</button></div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Income" value={`$${fmt(total)}`} subtitle="Based on filtered results" gradient="linear-gradient(135deg, #10B981, #059669)" icon={<DollarSign size={18} className="text-white/70" />} />
        <StatCard title="This Month" value={`$${fmt(thisMonthIncome)}`} icon={<Calendar size={18} />} />
        <StatCard title="Main Source" value={mainSource ? mainSource[0] : "—"} subtitle={mainSource ? `${pct(mainSource[1], total)}% of total` : ""} icon={<Wallet size={18} />} />
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">Income History</h3>
        <p className="text-xs text-gray-500 mb-4">View and filter your income records</p>
        <div className="flex gap-3 mb-4">
          <div className="flex items-center bg-gray-50 rounded-lg px-3 py-2 flex-1"><Search size={14} className="text-gray-400 mr-2" /><input className="bg-transparent text-sm outline-none w-full" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm" value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{incomeCategories.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-gray-100"><th className="text-left py-3 text-sm font-medium text-gray-500">Date</th><th className="text-left py-3 text-sm font-medium text-gray-500">Category</th><th className="text-left py-3 text-sm font-medium text-gray-500">Description</th><th className="text-right py-3 text-sm font-medium text-gray-500">Amount</th><th className="w-10"></th></tr></thead>
            <tbody>{filtered.map((r) => { const s = getCatStyle(r.category); return (
              <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50"><td className="py-3 text-sm text-gray-600">{r.date}</td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{r.category}</span></td><td className="py-3 text-sm text-gray-700">{r.description}</td><td className="py-3 text-sm font-semibold text-green-600 text-right">+${fmt(r.amount)}</td><td className="py-3"><button onClick={() => onDelete(r.id)} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button></td></tr>
            );})}</tbody>
          </table>
        ) : <EmptyState icon={<TrendingUp size={36} />} title="No income records" desc="Click 'Add Income' to get started" />}
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="Add Income">
        <div className="space-y-4">
          <div><label className="text-sm font-medium text-gray-700">Date</label><input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Category</label><select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{incomeCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="text-sm font-medium text-gray-700">Description</label><input className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="e.g. Monthly Salary" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Amount ($)</label><input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          <button onClick={handleAdd} className="w-full bg-green-600 text-white py-2.5 rounded-lg font-semibold hover:bg-green-700">Add Income</button>
        </div>
      </Modal>
    </div>
  );
}

function ExpensesPage({ expenses, onAdd, onDelete }) {
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], category: "Food & Beverage", description: "", amount: "" });

  const total = expenses.reduce((s, r) => s + r.amount, 0);
  const now = new Date();
  const thisMonthExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, e) => s + e.amount, 0);
  const byCat = expenses.reduce((m, e) => { m[e.category] = (m[e.category] || 0) + e.amount; return m; }, {});
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const filtered = expenses.filter((r) => r.description.toLowerCase().includes(search.toLowerCase()));

  const handleAdd = async () => {
    if (!form.description || !form.amount) return;
    await onAdd({ ...form, amount: parseFloat(form.amount) });
    setModal(false);
    setForm({ date: new Date().toISOString().split("T")[0], category: "Food & Beverage", description: "", amount: "" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900">Expense Management</h1><p className="text-gray-500 text-sm">Track and control your spending</p></div><button onClick={() => setModal(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-700"><Plus size={16} /> Add Expense</button></div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Expenses" value={`$${fmt(total)}`} subtitle="All time" gradient="linear-gradient(135deg, #EF4444, #DC2626)" icon={<AlertTriangle size={18} className="text-white/70" />} />
        <StatCard title="This Month" value={`$${fmt(thisMonthExp)}`} icon={<TrendingDown size={18} />} />
        <StatCard title="Top Category" value={topCat ? topCat[0] : "—"} subtitle={topCat ? `${pct(topCat[1], total)}% of total` : ""} icon={<Target size={18} />} />
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">Expense History</h3>
        <p className="text-xs text-gray-500 mb-4">View and filter your expense records</p>
        <div className="flex gap-3 mb-4"><div className="flex items-center bg-gray-50 rounded-lg px-3 py-2 flex-1"><Search size={14} className="text-gray-400 mr-2" /><input className="bg-transparent text-sm outline-none w-full" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-gray-100"><th className="text-left py-3 text-sm font-medium text-gray-500">Date</th><th className="text-left py-3 text-sm font-medium text-gray-500">Category</th><th className="text-left py-3 text-sm font-medium text-gray-500">Description</th><th className="text-right py-3 text-sm font-medium text-gray-500">Amount</th><th className="w-10"></th></tr></thead>
            <tbody>{filtered.map((r) => { const s = getCatStyle(r.category); return (
              <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50"><td className="py-3 text-sm text-gray-600">{r.date}</td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{r.category}</span></td><td className="py-3 text-sm text-gray-700">{r.description}</td><td className="py-3 text-sm font-semibold text-red-500 text-right">-${fmt(r.amount)}</td><td className="py-3"><button onClick={() => onDelete(r.id)} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button></td></tr>
            );})}</tbody>
          </table>
        ) : <EmptyState icon={<TrendingDown size={36} />} title="No expenses yet" desc="Click 'Add Expense' to start tracking" />}
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="Add Expense">
        <div className="space-y-4">
          <div><label className="text-sm font-medium text-gray-700">Date</label><input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Category</label><select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{expenseCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="text-sm font-medium text-gray-700">Description</label><input className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="e.g. Starbucks Coffee" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Amount ($)</label><input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          <button onClick={handleAdd} className="w-full bg-red-600 text-white py-2.5 rounded-lg font-semibold hover:bg-red-700">Add Expense</button>
        </div>
      </Modal>
    </div>
  );
}

function BalancePage({ incomes, expenses }) {
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const balance = totalIncome - totalExpense;

  const mInc = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, i) => s + i.amount, 0);
  const mExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === thisMonth && d.getFullYear() === thisYear; }).reduce((s, e) => s + e.amount, 0);
  const netIncome = mInc - mExp;

  const chartData = useMemo(() => {
    const data = [];
    let runBal = 0;
    for (let i = 5; i >= 0; i--) {
      const m = new Date(thisYear, thisMonth - i, 1);
      const mi = incomes.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0);
      const me = expenses.filter((x) => { const d = new Date(x.date); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).reduce((s, x) => s + x.amount, 0);
      runBal += mi - me;
      data.push({ month: monthNames[m.getMonth()], income: mi, expense: me, net: mi - me, balance: runBal });
    }
    return data;
  }, [incomes, expenses, thisMonth, thisYear]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Balance Monitoring</h1>
      <p className="text-gray-500 text-sm -mt-4">Track your financial health and cash flow</p>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Current Balance" value={`$${fmt(balance)}`} gradient="linear-gradient(135deg, #3B82F6, #2563EB)" icon={<Wallet size={18} className="text-white/70" />} />
        <StatCard title="Net Income" value={`$${fmt(netIncome)}`} subtitle={<span className={netIncome >= 0 ? "text-green-500" : "text-red-500"}>This month</span>} icon={<TrendingUp size={18} />} />
        <StatCard title="Monthly Growth" value={mInc > 0 ? `${pct(netIncome, mInc)}%` : "—"} icon={<DollarSign size={18} />} />
        <StatCard title="Savings Rate" value={mInc > 0 ? `${pct(netIncome, mInc)}%` : "—"} subtitle="of income saved" icon={<PiggyBank size={18} />} />
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">Balance Trend</h3>
        <p className="text-xs text-gray-500 mb-4">Your balance over the last 6 months</p>
        {chartData.some((d) => d.balance !== 0) ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} formatter={(v) => `$${fmt(v)}`} /><Area type="monotone" dataKey="balance" stroke="#3B82F6" fill="#3B82F620" strokeWidth={2.5} /></AreaChart>
          </ResponsiveContainer>
        ) : <EmptyState icon={<Wallet size={36} />} title="No data yet" desc="Add transactions to see your balance trend" />}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">Monthly Cash Flow</h3>
        <p className="text-xs text-gray-500 mb-4">Income, expenses, and net cash flow</p>
        {chartData.some((d) => d.income > 0 || d.expense > 0) ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 8, fontSize: 13 }} /><Legend /><Bar dataKey="income" fill="#10B981" name="Income" radius={[4, 4, 0, 0]} /><Bar dataKey="expense" fill="#EF4444" name="Expense" radius={[4, 4, 0, 0]} /><Bar dataKey="net" fill="#3B82F6" name="Net" radius={[4, 4, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        ) : <EmptyState icon={<BarChart3 size={36} />} title="No data yet" desc="Add transactions to see cash flow" />}
      </div>
    </div>
  );
}

function EvaluationPage({ incomes, expenses, goals }) {
  const now = new Date();
  const tm = now.getMonth();
  const ty = now.getFullYear();
  const mInc = incomes.filter((i) => { const d = new Date(i.date); return d.getMonth() === tm && d.getFullYear() === ty; }).reduce((s, i) => s + i.amount, 0);
  const mExp = expenses.filter((e) => { const d = new Date(e.date); return d.getMonth() === tm && d.getFullYear() === ty; }).reduce((s, e) => s + e.amount, 0);
  const savingsRate = mInc > 0 ? ((mInc - mExp) / mInc) * 100 : 0;
  const healthScore = Math.min(100, Math.round((savingsRate > 20 ? 30 : savingsRate * 1.5) + (mExp <= mInc ? 35 : 15) + (goals.length > 0 ? 20 : 0) + (incomes.length + expenses.length > 5 ? 15 : 5)));

  const radarData = [
    { subject: "Savings", A: Math.min(100, savingsRate * 2) },
    { subject: "Budget", A: mInc > 0 ? Math.min(100, ((mInc - mExp) / mInc) * 100 + 30) : 0 },
    { subject: "Income", A: Math.min(100, incomes.length * 10 + 20) },
    { subject: "Expenses", A: Math.min(100, mExp > 0 ? 100 - (mExp / (mInc || 1)) * 50 : 50) },
    { subject: "Goals", A: goals.length > 0 ? Math.min(100, goals.length * 25) : 0 },
  ];

  const recommendations = [];
  if (savingsRate > 20) recommendations.push({ icon: <CheckCircle size={24} className="text-green-500" />, title: "Great Savings!", desc: `You saved ${savingsRate.toFixed(1)}% of your income this month.`, bg: "bg-green-50" });
  if (savingsRate < 10 && mInc > 0) recommendations.push({ icon: <AlertTriangle size={24} className="text-orange-500" />, title: "Low Savings Rate", desc: "Try to save at least 20% of your income.", bg: "bg-orange-50" });
  if (mExp > mInc && mInc > 0) recommendations.push({ icon: <AlertTriangle size={24} className="text-red-500" />, title: "Overspending Alert", desc: "Your expenses exceed your income this month!", bg: "bg-red-50" });
  if (goals.length === 0) recommendations.push({ icon: <Lightbulb size={24} className="text-yellow-500" />, title: "Set Financial Goals", desc: "Create savings goals to stay motivated.", bg: "bg-yellow-50" });
  if (incomes.length === 0 && expenses.length === 0) recommendations.push({ icon: <Lightbulb size={24} className="text-blue-500" />, title: "Start Tracking", desc: "Add your first income and expense to get insights.", bg: "bg-blue-50" });
  if (recommendations.length === 0) recommendations.push({ icon: <Award size={24} className="text-purple-500" />, title: "You're Doing Great!", desc: "Keep up the excellent financial habits.", bg: "bg-purple-50" });

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 via-blue-500 to-purple-600 rounded-2xl p-8 text-white">
        <div className="flex items-center gap-2 mb-1"><Sparkles size={20} /><h1 className="text-2xl font-bold">Monthly Financial Evaluation</h1></div>
        <p className="text-white/80">Insights and recommendations for {monthNames[tm]} {ty}</p>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900">Financial Health Analysis</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}><PolarGrid stroke="#e5e7eb" /><PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} /><PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }}  /><Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} /><Radar dataKey="A" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} strokeWidth={2} /></RadarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-6 text-white flex flex-col justify-between">
          <div><h3 className="font-semibold">Overall Score</h3><p className="text-sm text-white/80">Your financial health rating</p></div>
          <div className="text-center"><div className="text-7xl font-bold">{healthScore}</div><span className="inline-block bg-white text-green-600 text-sm font-semibold px-4 py-1 rounded-full mt-2">{healthScore >= 80 ? "Excellent" : healthScore >= 60 ? "Good" : "Needs Work"}</span></div>
          <div><div className="w-full bg-white/30 rounded-full h-1.5"><div className="bg-white h-1.5 rounded-full" style={{ width: `${healthScore}%` }} /></div></div>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-1"><Sparkles size={18} className="text-purple-500" /><h3 className="font-semibold text-gray-900">Recommendations</h3></div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          {recommendations.map((r, i) => (
            <div key={i} className={`${r.bg} rounded-xl p-5`}><div className="flex items-start gap-3">{r.icon}<div><h4 className="font-semibold text-gray-900 text-sm">{r.title}</h4><p className="text-xs text-gray-600 mt-1">{r.desc}</p></div></div></div>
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

function TransactionsPage({ incomes, expenses }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const all = useMemo(() => [
    ...incomes.map((i) => ({ ...i, type: "income" })),
    ...expenses.map((e) => ({ ...e, type: "expense" })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)), [incomes, expenses]);

  const filtered = all.filter((t) => {
    if (typeFilter === "Income" && t.type !== "income") return false;
    if (typeFilter === "Expense" && t.type !== "expense") return false;
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const totalInc = filtered.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExp = filtered.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900">Transaction History</h1><p className="text-gray-500 text-sm">Complete record of all your financial transactions</p></div></div>
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Income" value={`+$${fmt(totalInc)}`} subtitle={`${filtered.filter((t) => t.type === "income").length} transactions`} icon={<TrendingUp size={18} />} />
        <StatCard title="Total Expenses" value={`-$${fmt(totalExp)}`} subtitle={`${filtered.filter((t) => t.type === "expense").length} transactions`} icon={<TrendingDown size={18} />} />
        <StatCard title="Net Amount" value={`$${fmt(totalInc - totalExp)}`} subtitle={`${filtered.length} total`} icon={<DollarSign size={18} />} />
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">All Transactions</h3>
        <div className="flex gap-3 mb-4 mt-3">
          <div className="flex items-center bg-gray-50 rounded-lg px-3 py-2 w-64"><Search size={14} className="text-gray-400 mr-2" /><input className="bg-transparent text-sm outline-none w-full" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option>All Types</option><option>Income</option><option>Expense</option></select>
        </div>
        {filtered.length > 0 ? (
          <table className="w-full"><thead><tr className="border-b border-gray-100"><th className="text-left py-3 text-sm font-medium text-gray-500">Date</th><th className="text-left py-3 text-sm font-medium text-gray-500">Type</th><th className="text-left py-3 text-sm font-medium text-gray-500">Category</th><th className="text-left py-3 text-sm font-medium text-gray-500">Description</th><th className="text-right py-3 text-sm font-medium text-gray-500">Amount</th></tr></thead>
            <tbody>{filtered.map((t, i) => { const s = getCatStyle(t.category); return (
              <tr key={i} className="border-b border-gray-50 hover:bg-gray-50"><td className="py-3 text-sm text-gray-600">{t.date}</td><td className="py-3"><span className={`text-xs font-medium px-2.5 py-1 rounded-full ${t.type === "income" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>{t.type}</span></td><td className="py-3"><span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.text }}>{t.category}</span></td><td className="py-3 text-sm text-gray-700">{t.description}</td><td className={`py-3 text-sm font-semibold text-right ${t.type === "income" ? "text-green-600" : "text-red-500"}`}>{t.type === "income" ? "+" : "-"}${fmt(t.amount)}</td></tr>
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
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const totalCurrent = goals.reduce((s, g) => s + g.current, 0);
  const overallPct = totalTarget > 0 ? ((totalCurrent / totalTarget) * 100).toFixed(1) : "0.0";
  const goalColors = ["#3B82F6", "#10B981", "#8B5CF6", "#F97316", "#EC4899", "#14B8A6"];

  const handleAdd = async () => {
    if (!form.name || !form.target || !form.deadline) return;
    await onAdd({ ...form, target: parseFloat(form.target), current: parseFloat(form.current || 0) });
    setModal(false);
    setForm({ name: "", category: "Education", target: "", current: "", deadline: "" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900">Financial Goals</h1><p className="text-gray-500 text-sm">Set and track your savings goals</p></div><button onClick={() => setModal(true)} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-700"><Plus size={16} /> Create Goal</button></div>
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Total Goals" value={goals.length} subtitle="Active goals" gradient="linear-gradient(135deg, #3B82F6, #2563EB)" icon={<Target size={18} className="text-white/70" />} />
        <StatCard title="Target Amount" value={`$${fmt(totalTarget)}`} subtitle="Total to save" icon={<DollarSign size={18} />} />
        <StatCard title="Current Savings" value={`$${fmt(totalCurrent)}`} subtitle={<span className="text-green-500">{overallPct}% of target</span>} icon={<TrendingUp size={18} />} />
        <StatCard title="Completed" value={goals.filter((g) => g.current >= g.target).length} subtitle="Goals achieved" icon={<Award size={18} />} />
      </div>
      {goals.length > 0 && (
        <div className="bg-gradient-to-r from-blue-600 via-purple-500 to-blue-500 rounded-2xl p-6 text-white">
          <h3 className="font-semibold">Overall Progress</h3>
          <p className="text-sm text-white/80">Total progress towards all your financial goals</p>
          <div className="flex items-center justify-between mt-4"><span className="text-sm">${fmt(totalCurrent)} / ${fmt(totalTarget)}</span><span className="text-3xl font-bold">{overallPct}%</span></div>
          <div className="w-full bg-white/30 rounded-full h-3 mt-2"><div className="bg-white h-3 rounded-full" style={{ width: `${overallPct}%` }} /></div>
          <p className="text-sm text-white/80 mt-2">${fmt(totalTarget - totalCurrent)} remaining</p>
        </div>
      )}
      {goals.length > 0 ? (
        <div className="grid grid-cols-2 gap-4">
          {goals.map((g, i) => { const goalPct = ((g.current / g.target) * 100).toFixed(1); const remaining = g.target - g.current; const deadline = new Date(g.deadline); const months = Math.max(1, Math.ceil((deadline - new Date()) / (1000 * 60 * 60 * 24 * 30))); const monthly = (remaining / months).toFixed(2); const color = goalColors[i % goalColors.length]; return (
            <div key={g.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="h-1.5" style={{ background: color }} />
              <div className="p-5">
                <div className="flex items-center justify-between mb-1"><h4 className="font-semibold text-gray-900">{g.name}</h4><button onClick={() => onDelete(g.id)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button></div>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{g.category}</span>
                <div className="mt-4"><div className="flex justify-between text-sm mb-1"><span className="text-gray-500">Progress</span><span className="font-semibold">{goalPct}%</span></div><div className="w-full bg-gray-100 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${Math.min(100, goalPct)}%`, background: color }} /></div><div className="flex justify-between text-xs text-gray-500 mt-1"><span>${fmt(g.current)}</span><span>${fmt(g.target)}</span></div></div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="flex items-center gap-2"><DollarSign size={14} className="text-gray-400" /><div><div className="text-xs text-gray-500">Remaining</div><div className="text-sm font-semibold">${fmt(remaining)}</div></div></div>
                  <div className="flex items-center gap-2"><Calendar size={14} className="text-gray-400" /><div><div className="text-xs text-gray-500">Deadline</div><div className="text-sm font-semibold">{g.deadline}</div></div></div>
                </div>
                <div className="mt-3 bg-purple-50 rounded-lg p-3"><div className="text-xs text-gray-500">Monthly savings needed:</div><div className="text-base font-bold text-purple-600">${monthly}/month</div></div>
              </div>
            </div>
          );})}
        </div>
      ) : <EmptyState icon={<Target size={48} />} title="No goals yet" desc="Click 'Create Goal' to set your first savings goal" />}
      <Modal open={modal} onClose={() => setModal(false)} title="Create Goal">
        <div className="space-y-4">
          <div><label className="text-sm font-medium text-gray-700">Goal Name</label><input className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="e.g. New Laptop" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Category</label><select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{goalCategories.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="text-sm font-medium text-gray-700">Target Amount ($)</label><input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="1500.00" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Current Savings ($)</label><input type="number" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" placeholder="0.00" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} /></div>
          <div><label className="text-sm font-medium text-gray-700">Deadline</label><input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mt-1" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
          <button onClick={handleAdd} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700">Create Goal</button>
        </div>
      </Modal>
    </div>
  );
}

function ProfilePage({ user, profile, onSave }) {
  const [form, setForm] = useState(profile);
  useEffect(() => { setForm(profile); }, [profile]);
  const [saving, setSaving] = useState(false);
  const handleSave = async () => { setSaving(true); await onSave(form); setSaving(false); };
  const initials = form.fullName ? form.fullName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "U";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile & Settings</h1>
      <p className="text-gray-500 text-sm -mt-4">Manage your account settings and preferences</p>
      <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
        <h3 className="font-semibold text-gray-900">Personal Information</h3>
        <p className="text-xs text-gray-500 mb-6">Update your personal details</p>
        <div className="flex items-center gap-5 mb-8">
          <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">{initials}</div>
        </div>
        <div className="grid grid-cols-2 gap-5">
          {[{ k: "fullName", label: "Full Name", icon: <User size={16} className="text-gray-400" /> },
            { k: "email", label: "Email Address", icon: <Mail size={16} className="text-gray-400" />, disabled: true },
            { k: "phone", label: "Phone Number" },
            { k: "university", label: "University", icon: <GraduationCap size={16} className="text-gray-400" /> },
            { k: "major", label: "Major" },
            { k: "academicYear", label: "Academic Year" },
          ].map((f) => (
            <div key={f.k}><label className="text-sm font-medium text-gray-700 mb-1.5 block">{f.label}</label>
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5">{f.icon && <span className="mr-2">{f.icon}</span>}<input className="outline-none text-sm flex-1 text-gray-700 disabled:bg-gray-50" value={form[f.k] || ""} disabled={f.disabled} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} /></div>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-6"><button onClick={handleSave} disabled={saving} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 hover:bg-blue-700 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : "💾"} Save Changes</button></div>
      </div>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState("dashboard");
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [goals, setGoals] = useState([]);
  const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", university: "", major: "", academicYear: "" });

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
    return unsub;
  }, []);

  // Firestore listeners
  useEffect(() => {
    if (!user) { setIncomes([]); setExpenses([]); setGoals([]); return; }
    const uid = user.uid;
    const unsubs = [];

    unsubs.push(onSnapshot(query(collection(db, "users", uid, "incomes"), orderBy("date", "desc")), (snap) => {
      setIncomes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }));
    unsubs.push(onSnapshot(query(collection(db, "users", uid, "expenses"), orderBy("date", "desc")), (snap) => {
      setExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }));
    unsubs.push(onSnapshot(collection(db, "users", uid, "goals"), (snap) => {
      setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }));
    // Profile
    getDoc(doc(db, "users", uid, "data", "profile")).then((snap) => {
      if (snap.exists()) setProfile(snap.data());
      else setProfile({ fullName: user.displayName || "", email: user.email || "", phone: "", university: "", major: "", academicYear: "" });
    });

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

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 size={32} className="animate-spin text-blue-600" /></div>;
  if (!user) return <AuthPage />;

  const pages = {
    dashboard: () => <DashboardPage incomes={incomes} expenses={expenses} goals={goals} />,
    income: () => <IncomePage incomes={incomes} onAdd={addIncome} onDelete={deleteIncome} />,
    expenses: () => <ExpensesPage expenses={expenses} onAdd={addExpense} onDelete={deleteExpense} />,
    balance: () => <BalancePage incomes={incomes} expenses={expenses} />,
    evaluation: () => <EvaluationPage incomes={incomes} expenses={expenses} goals={goals} />,
    transactions: () => <TransactionsPage incomes={incomes} expenses={expenses} />,
    goals: () => <GoalsPage goals={goals} onAdd={addGoal} onDelete={deleteGoal} />,
    profile: () => <ProfilePage user={user} profile={profile} onSave={saveProfile} />,
  };
  const Page = pages[activePage];

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active={activePage} setActive={setActivePage} />
      <div className="ml-64"><TopBar user={user} onLogout={handleLogout} /><main className="p-6"><Page /></main></div>
    </div>
  );
}
