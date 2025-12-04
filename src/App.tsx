import { useState, useEffect } from 'react';
import { Calendar, Clock, User, LogOut, Check, Plus, X, Sparkles, Leaf, ChevronRight, Lock } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, collection, addDoc, updateDoc, onSnapshot, doc, query, deleteDoc } from 'firebase/firestore';

// --- PASTE YOUR FIREBASE KEYS BELOW ---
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

  if (loading) return <div className="p-10 text-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800">
      {!user ? <AuthScreen setRole={setRole} /> : <Dashboard user={user} role={role} logout={() => signOut(auth)} />}
    </div>
  );
}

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
      setError('Invalid Admin Passcode.');
      return;
    }
    try {
      const cred = isLogin ? await signInWithEmailAndPassword(auth, email, password) : await createUserWithEmailAndPassword(auth, email, password);
      const newRole = isTherapist ? 'therapist' : 'client';
      setRole(newRole);
      localStorage.setItem(`role_${cred.user.uid}`, newRole);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-200 p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h1 className="text-2xl font-serif text-center mb-6">GMB Holistic Therapies</h1>
        <form onSubmit={handleAuth} className="space-y-4">
          <input type="email" placeholder="Email" required className="w-full p-2 border rounded" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="Password" required className="w-full p-2 border rounded" value={password} onChange={e => setPassword(e.target.value)} />
          
          <div className="p-3 bg-stone-50 border rounded cursor-pointer" onClick={() => setIsTherapist(!isTherapist)}>
             <div className="flex items-center gap-2">
               <div className={`w-4 h-4 rounded-full ${isTherapist ? 'bg-teal-500' : 'bg-gray-300'}`} />
               <span className="text-sm">I am a Therapist</span>
             </div>
             {isTherapist && <input type="password" placeholder="Admin Code" className="mt-2 w-full p-1 border rounded text-sm" value={adminCode} onClick={e => e.stopPropagation()} onChange={e => setAdminCode(e.target.value)} />}
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" className="w-full py-2 bg-teal-600 text-white rounded hover:bg-teal-700">
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <button onClick={() => setIsLogin(!isLogin)} className="w-full mt-4 text-sm text-stone-500">
          {isLogin ? "Need an account? Sign Up" : "Have an account? Sign In"}
        </button>
      </div>
    </div>
  );
}
function Dashboard({ user, role, logout }: { user: FirebaseUser, role: string | null, logout: () => void }) {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="bg-white border-b p-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2 font-serif text-lg text-teal-800">
          <Leaf className="w-5 h-5" /> GMB Therapies
        </div>
        <button onClick={logout} className="p-2 hover:bg-red-50 rounded-full text-stone-500"><LogOut className="w-5 h-5" /></button>
      </nav>
      <main className="p-4 max-w-4xl mx-auto w-full">
        {role === 'therapist' ? <TherapistView /> : <ClientView user={user} />}
      </main>
    </div>
  );
}

function TherapistView() {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [type, setType] = useState('Holistic Massage');
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'appointments'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      apps.sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
      setAppointments(apps);
    });
    return () => unsubscribe();
  }, []);

  const addSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) return;
    await addDoc(collection(db, 'appointments'), {
      date, time, type, status: 'open', therapistEmail: auth.currentUser?.email
    });
    setTime('');
  };

  const deleteSlot = async (id: string) => {
    if(confirm('Delete slot?')) await deleteDoc(doc(db, 'appointments', id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded shadow border">
        <h2 className="text-lg font-medium mb-4 flex gap-2"><Calendar className="w-5 h-5" /> Add Slot</h2>
        <form onSubmit={addSlot} className="flex flex-col md:flex-row gap-4">
          <input type="date" required className="p-2 border rounded" value={date} onChange={e => setDate(e.target.value)} />
          <input type="time" required className="p-2 border rounded" value={time} onChange={e => setTime(e.target.value)} />
          <select className="p-2 border rounded" value={type} onChange={e => setType(e.target.value)}>
            <option>Holistic Massage</option><option>Reiki</option><option>Acupuncture</option>
          </select>
          <button type="submit" className="p-2 bg-teal-600 text-white rounded"><Plus className="w-5 h-5" /></button>
        </form>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-stone-500">Your Schedule</h3>
        {appointments.map(slot => (
          <div key={slot.id} className={`p-4 rounded border flex justify-between ${slot.status === 'booked' ? 'bg-teal-50 border-teal-200' : 'bg-white'}`}>
            <div>
              <p className="font-bold">{slot.date} @ {slot.time}</p>
              <p className="text-sm">{slot.type} - <span className="uppercase">{slot.status}</span></p>
              {slot.clientName && <p className="text-xs text-teal-700 mt-1">Client: {slot.clientName}</p>}
            </div>
            <button onClick={() => deleteSlot(slot.id)} className="text-red-400"><X className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClientView({ user }: { user: FirebaseUser }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'appointments')), (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      apps.sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
      setAppointments(apps);
    });
    return () => unsubscribe();
  }, []);

  const book = async (id: string) => {
    await updateDoc(doc(db, 'appointments', id), { status: 'booked', clientId: user.uid, clientName: user.email });
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {appointments.filter(a => a.status === 'open').map(slot => (
        <div key={slot.id} className="bg-white p-5 rounded-xl border hover:shadow-lg transition">
          <h3 className="font-bold text-lg">{slot.type}</h3>
          <p className="text-stone-500">{slot.date} at {slot.time}</p>
          <button onClick={() => book(slot.id)} className="w-full mt-4 py-2 bg-stone-900 text-white rounded flex justify-center gap-2">
            Book Now <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ))}
      {appointments.filter(a => a.status === 'open').length === 0 && <p>No slots available.</p>}
    </div>
  );
}