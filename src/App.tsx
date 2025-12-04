import { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  User, 
  LogOut, 
  Check, 
  Plus, 
  X,
  Sparkles,
  Leaf,
  ChevronRight,
  History,
  Lock
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  updateDoc, 
  onSnapshot, 
  doc, 
  query, 
  deleteDoc
} from 'firebase/firestore';

// --- REPLACE WITH YOUR REAL FIREBASE KEYS ---
const firebaseConfig = {
  apiKey: "AIzaSyBqe4LpUf55RkHtKf6SLHplNaWVmuTnOks",
  authDomain: "gmb-3fe6a.firebaseapp.com",
  projectId: "gmb-3fe6a",
  storageBucket: "gmb-3fe6a.firebasestorage.app",
  messagingSenderId: "764557706904",
  appId: "1:764557706904:web:68ae873ecaa81e0af572ed",
  measurementId: "G-8Z6K986PVR"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Types ---
interface Appointment {
  id: string;
  date: string;
  time: string;
  type: string;
  status: string;
  clientName?: string;
  clientId?: string;
  therapistEmail?: string;
}

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        const savedRole = localStorage.getItem(`role_${currentUser.uid}`);
        if (savedRole) setRole(savedRole);
      }
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <Leaf className="w-10 h-10 text-teal-600 mb-4" />
          <p className="text-stone-500 font-light">Loading your sanctuary...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800 selection:bg-teal-100">
      {!user ? (
        <AuthScreen setRole={setRole} />
      ) : (
        <Dashboard user={user} role={role} logout={() => signOut(auth)} />
      )}
    </div>
  );
}

// --- Auth Screen ---
function AuthScreen({ setRole }: { setRole: (role: string) => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isTherapist, setIsTherapist] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [error, setError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isTherapist && adminCode !== 'GMB2025') {
      setError('Invalid Admin Passcode. Access denied.');
      return;
    }

    try {
      let userCred;
      if (isLogin) {
        userCred = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCred = await createUserWithEmailAndPassword(auth, email, password);
      }
      
      const newRole = isTherapist ? 'therapist' : 'client';
      setRole(newRole);
      localStorage.setItem(`role_${userCred.user.uid}`, newRole);
      
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('https://images.unsplash.com/photo-1600607686527-6fb886090705?q=80&w=2725&auto=format&fit=crop')] bg-cover bg-center">
      <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"></div>
      <div className="relative bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-xl w-full max-w-md border border-white/20">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-full bg-teal-50 text-teal-600 mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif text-stone-800 mb-2">GMB Holistic Therapies</h1>
          <p className="text-stone-500 text-sm">Holistic healing at your fingertips</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-500 uppercase tracking-wide mb-1">Email</label>
            <input 
              type="email" 
              required
              className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 uppercase tracking-wide mb-1">Password</label>
            <input 
              type="password" 
              required
              className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="p-3 bg-stone-50 rounded-lg border border-stone-100 transition-all duration-300">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setIsTherapist(!isTherapist)}>
              <div className={`w-10 h-6 rounded-full p-1 transition-colors duration-300 ${isTherapist ? 'bg-teal-500' : 'bg-stone-300'}`}>
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${isTherapist ? 'translate-x-4' : ''}`} />
              </div>
              <span className="text-sm text-stone-600">Therapist Access</span>
            </div>
            {isTherapist && (
              <div className="mt-3 pt-3 border-t border-stone-200 animate-in fade-in slide-in-from-top-2">
                <label className="block text-xs font-medium text-teal-600 uppercase tracking-wide mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Admin Passcode
                </label>
                <input 
                  type="password" 
                  placeholder="Enter admin code"
                  className="w-full px-3 py-2 bg-white border border-teal-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                />
              </div>
            )}
          </div>
          {error && <p className="text-red-500 text-sm text-center bg-red-50 p-2 rounded animate-pulse">{error}</p>}
          <button type="submit" className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg shadow-lg shadow-teal-600/20 font-medium transition-all transform active:scale-[0.98]">
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <button onClick={() => setIsLogin(!isLogin)} className="text-stone-500 hover:text-teal-600 text-sm font-medium transition-colors">
            {isLogin ? "New here? Create an account" : "Already have an account? Sign In"}
          </button