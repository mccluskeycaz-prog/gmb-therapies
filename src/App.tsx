import React, { useState, useEffect } from 'react';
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
  signInWithCustomToken,
  signInAnonymously
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  updateDoc, 
  onSnapshot, 
  doc, 
  query, 
  where,
  deleteDoc
} from 'firebase/firestore';

// --- Firebase Initialization ---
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
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app';

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null); // 'therapist' or 'client'

  // Auth Initialization
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          // Note: In a real production app, you might want to force login first.
          // For this demo, we wait for user action on the AuthScreen.
        }
      } catch (error) {
        console.error("Auth initialization failed:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      // For this demo, we persist role in localStorage so it survives refreshes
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
function AuthScreen({ setRole }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isTherapist, setIsTherapist] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [error, setError] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');

    // Security Check for Therapists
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
      
      // Set Role Logic
      const newRole = isTherapist ? 'therapist' : 'client';
      setRole(newRole);
      localStorage.setItem(`role_${userCred.user.uid}`, newRole);
      
    } catch (err) {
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
              <div 
                className={`w-10 h-6 rounded-full p-1 transition-colors duration-300 ${isTherapist ? 'bg-teal-500' : 'bg-stone-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${isTherapist ? 'translate-x-4' : ''}`} />
              </div>
              <span className="text-sm text-stone-600">Therapist Access</span>
            </div>

            {/* Admin Code Input - Only shows if Therapist is selected */}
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
                <p className="text-[10px] text-stone-400 mt-1">Passcode required for therapist view.</p>
              </div>
            )}
          </div>

          {error && <p className="text-red-500 text-sm text-center bg-red-50 p-2 rounded animate-pulse">{error}</p>}

          <button 
            type="submit" 
            className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg shadow-lg shadow-teal-600/20 font-medium transition-all transform active:scale-[0.98]"
          >
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-stone-500 hover:text-teal-600 text-sm font-medium transition-colors"
          >
            {isLogin ? "New here? Create an account" : "Already have an account? Sign In"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Main Dashboard Switcher ---
function Dashboard({ user, role, logout }) {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2">
          <Leaf className="text-teal-600 w-5 h-5" />
          <span className="font-serif text-lg font-medium text-stone-800">GMB Holistic Therapies</span>
          <span className={`px-2 py-0.5 text-xs rounded-full uppercase tracking-wider ${role === 'therapist' ? 'bg-teal-100 text-teal-800' : 'bg-stone-100 text-stone-500'}`}>
            {role === 'therapist' ? 'Therapist View' : 'Client View'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-medium text-stone-700">{user.email}</span>
            <span className="text-[10px] text-stone-400">ID: {user.uid.slice(0,6)}...</span>
          </div>
          <button 
            onClick={logout}
            className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8">
        {role === 'therapist' ? <TherapistView /> : <ClientView user={user} />}
      </main>
    </div>
  );
}

// --- Therapist Component ---
function TherapistView() {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [type, setType] = useState('Holistic Massage');
  const [appointments, setAppointments] = useState([]);

  // Fetch all appointments (Open and Booked)
  useEffect(() => {
    // Note: In production, check for auth.currentUser before querying
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'appointments')
    );
    
    // We fetch ALL appointments for the public collection (shared schedule)
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Sort in JS
      apps.sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
      });

      setAppointments(apps);
    }, (error) => console.error("Snapshot error:", error));

    return () => unsubscribe();
  }, []);

  const addSlot = async (e) => {
    e.preventDefault();
    if (!date || !time) return;

    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'appointments'), {
        date,
        time,
        type,
        status: 'open',
        therapistEmail: auth.currentUser.email,
        createdAt: new Date().toISOString()
      });
      // Reset form but keep date for convenience
      setTime('');
    } catch (error) {
      console.error("Error adding slot:", error);
    }
  };

  const deleteSlot = async (id) => {
    if(!confirm('Remove this slot?')) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'appointments', id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8">
      {/* Create Slot Card */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
        <div className="flex items-center gap-2 mb-6 text-teal-700">
          <Calendar className="w-5 h-5" />
          <h2 className="text-lg font-medium">Add Availability</h2>
        </div>
        
        <form onSubmit={addSlot} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="w-full md:w-1/3">
            <label className="block text-xs font-medium text-stone-500 mb-1">Date</label>
            <input 
              type="date" 
              required
              min={new Date().toISOString().split('T')[0]}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              value={date}
              onChange={e => setDate(e.target.value)}
            />
          </div>
          <div className="w-full md:w-1/4">
            <label className="block text-xs font-medium text-stone-500 mb-1">Time</label>
            <input 
              type="time" 
              required
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              value={time}
              onChange={e => setTime(e.target.value)}
            />
          </div>
          <div className="w-full md:w-1/3">
            <label className="block text-xs font-medium text-stone-500 mb-1">Treatment Type</label>
            <select 
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option>Holistic Massage</option>
              <option>Reiki Healing</option>
              <option>Acupuncture</option>
              <option>Consultation</option>
            </select>
          </div>
          <button type="submit" className="w-full md:w-auto p-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex items-center justify-center gap-2">
            <Plus className="w-5 h-5" />
            <span className="md:hidden">Add Slot</span>
          </button>
        </form>
      </div>

      {/* Schedule List */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Open Slots */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-stone-400 uppercase tracking-wider">Open Slots</h3>
          {appointments.filter(a => a.status === 'open').length === 0 && (
            <p className="text-stone-400 italic text-sm">No open slots added yet.</p>
          )}
          {appointments.filter(a => a.status === 'open').map(slot => (
            <div key={slot.id} className="group bg-white p-4 rounded-lg border border-stone-200 border-l-4 border-l-teal-400 flex justify-between items-center shadow-sm hover:shadow-md transition-all">
              <div>
                <p className="font-medium text-stone-800">{new Date(slot.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                <div className="flex items-center gap-2 text-stone-500 text-sm mt-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatTime(slot.time)}</span>
                  <span className="text-stone-300">•</span>
                  <span>{slot.type}</span>
                </div>
              </div>
              <button 
                onClick={() => deleteSlot(slot.id)}
                className="opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:bg-red-50 rounded-full transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Booked Appointments */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-stone-400 uppercase tracking-wider">Upcoming Bookings</h3>
          {appointments.filter(a => a.status === 'booked').length === 0 && (
            <p className="text-stone-400 italic text-sm">No bookings yet.</p>
          )}
          {appointments.filter(a => a.status === 'booked').map(slot => (
            <div key={slot.id} className="bg-white p-4 rounded-lg border border-stone-200 border-l-4 border-l-stone-800 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-stone-800">{new Date(slot.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  <p className="text-teal-600 font-medium">{formatTime(slot.time)}</p>
                  <div className="mt-2 flex items-center gap-2 bg-stone-50 px-2 py-1 rounded text-xs text-stone-600 w-fit">
                    <User className="w-3 h-3" />
                    {slot.clientName || 'Unknown Client'}
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full mb-2">
                    Confirmed
                  </span>
                  <p className="text-xs text-stone-400">{slot.type}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Client Component ---
function ClientView({ user }) {
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState('book'); // 'book' or 'my-bookings'

  // Fetch data
  useEffect(() => {
    if (!user) return;
    
    // Fetch shared appointments
    const q = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'appointments')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort
      apps.sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
      });
      setAppointments(apps);
    });
    return () => unsubscribe();
  }, [user]);

  const bookSlot = async (slot) => {
    try {
      const slotRef = doc(db, 'artifacts', appId, 'public', 'data', 'appointments', slot.id);
      await updateDoc(slotRef, {
        status: 'booked',
        clientId: user.uid,
        clientName: user.email,
        bookedAt: new Date().toISOString()
      });
      alert(`Booking confirmed for ${slot.date} at ${slot.time}!`);
      setActiveTab('my-bookings');
    } catch (error) {
      console.error("Booking failed:", error);
      alert("Something went wrong. This slot might have just been taken.");
    }
  };

  const cancelBooking = async (slot) => {
    if(!confirm("Cancel this appointment? This will free up the slot.")) return;
    try {
      const slotRef = doc(db, 'artifacts', appId, 'public', 'data', 'appointments', slot.id);
      await updateDoc(slotRef, {
        status: 'open',
        clientId: null,
        clientName: null,
        bookedAt: null
      });
    } catch (err) {
      console.error(err);
    }
  };

  const myBookings = appointments.filter(a => a.clientId === user.uid);
  const openSlots = appointments.filter(a => a.status === 'open');

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-4 border-b border-stone-200">
        <button 
          onClick={() => setActiveTab('book')}
          className={`pb-3 px-1 text-sm font-medium transition-all ${activeTab === 'book' ? 'text-teal-600 border-b-2 border-teal-600' : 'text-stone-400 hover:text-stone-600'}`}
        >
          Book a Treatment
        </button>
        <button 
          onClick={() => setActiveTab('my-bookings')}
          className={`pb-3 px-1 text-sm font-medium transition-all ${activeTab === 'my-bookings' ? 'text-teal-600 border-b-2 border-teal-600' : 'text-stone-400 hover:text-stone-600'}`}
        >
          My Appointments ({myBookings.length})
        </button>
      </div>

      {activeTab === 'book' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {openSlots.length === 0 ? (
            <div className="col-span-full text-center py-12 bg-white rounded-xl border border-dashed border-stone-300">
              <p className="text-stone-400">No available slots at the moment.</p>
              <p className="text-stone-300 text-sm mt-1">Please check back later.</p>
            </div>
          ) : (
            openSlots.map(slot => (
              <div key={slot.id} className="bg-white p-5 rounded-xl border border-stone-200 hover:border-teal-300 hover:shadow-lg transition-all duration-300 group">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-teal-50 p-2 rounded-lg text-teal-600">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold bg-stone-100 text-stone-500 px-2 py-1 rounded">
                    {slot.type}
                  </span>
                </div>
                
                <h3 className="font-semibold text-stone-800 text-lg">
                  {new Date(slot.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </h3>
                <p className="text-stone-500 mb-6">{formatTime(slot.time)}</p>

                <button 
                  onClick={() => bookSlot(slot)}
                  className="w-full py-2.5 rounded-lg bg-stone-900 text-white font-medium text-sm group-hover:bg-teal-600 transition-colors flex items-center justify-center gap-2"
                >
                  Book Session <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'my-bookings' && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <div className="text-center py-12">
              <History className="w-12 h-12 text-stone-200 mx-auto mb-4" />
              <p className="text-stone-500">You haven't booked any treatments yet.</p>
            </div>
          ) : (
            myBookings.map(slot => (
              <div key={slot.id} className="bg-white p-6 rounded-xl border border-teal-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-start gap-4">
                  <div className="bg-green-50 p-3 rounded-full text-green-600">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-stone-800 text-lg">{slot.type}</h3>
                    <p className="text-stone-600">
                      {new Date(slot.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-teal-600 font-medium mt-1">{formatTime(slot.time)}</p>
                  </div>
                </div>
                <button 
                  onClick={() => cancelBooking(slot)}
                  className="px-4 py-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-lg text-sm transition-colors"
                >
                  Cancel Booking
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// --- Helper Functions ---
function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':');
  const d = new Date();
  d.setHours(hours);
  d.setMinutes(minutes);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}