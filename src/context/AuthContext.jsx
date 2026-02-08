import { createContext, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

const LOGOUT_DELAY_MS = 500;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const pendingNullRef = useRef(null);
  const establishedSessionRef = useRef(false);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (pendingNullRef.current) {
        clearTimeout(pendingNullRef.current);
        pendingNullRef.current = null;
      }

      if (firebaseUser) {
        establishedSessionRef.current = true;
        setUser(firebaseUser);
        try {
          const profileRef = doc(db, "users", firebaseUser.uid);
          const snap = await getDoc(profileRef);

          // AUTO-CREATE ADMIN PROFILE IF MISSING
          if (snap.exists()) {
            setUserProfile(snap.data());
          } else {
            await setDoc(profileRef, {
              name: "admin",
              role: "admin",
              createdAt: new Date()
            });
            setUserProfile({
              name: "admin",
              role: "admin"
            });
          }
        } finally {
          setLoading(false);
        }
      } else {
        if (loggingOutRef.current) {
          establishedSessionRef.current = false;
          loggingOutRef.current = false;
          setUser(null);
          setUserProfile(null);
          setLoading(false);
          return;
        }
        if (establishedSessionRef.current) return;

        pendingNullRef.current = setTimeout(() => {
          setUser(null);
          setUserProfile(null);
          setLoading(false);
          pendingNullRef.current = null;
        }, LOGOUT_DELAY_MS);
      }
    });
    return () => {
      if (pendingNullRef.current) clearTimeout(pendingNullRef.current);
      unsub();
    };
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profileRef = doc(db, "users", cred.user.uid);
    const snap = await getDoc(profileRef);

    // AUTO-CREATE ADMIN PROFILE IF MISSING ON LOGIN
    let profile;
    if (!snap.exists()) {
      await setDoc(profileRef, {
        name: "admin",
        role: "admin",
        createdAt: new Date()
      });
      profile = { name: "admin", role: "admin" };
    } else {
      profile = snap.data();
    }

    setUserProfile(profile);
    establishedSessionRef.current = true;
    return profile;
  };

  const logout = () => {
    loggingOutRef.current = true;
    signOut(auth);
  };

  const value = { user, userProfile, loading, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
