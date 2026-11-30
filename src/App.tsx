import { useEffect, useState } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Session } from "@supabase/supabase-js";
import { supabase, configured } from "./lib/supabase";
import { api, type Profile } from "./lib/api";
import AuthPage from "./pages/AuthPage";
import Onboarding from "./pages/Onboarding";
import Home from "./pages/Home";
import EquipmentPage from "./pages/EquipmentPage";
import NewEquipment from "./pages/NewEquipment";
import ClinicPage from "./pages/ClinicPage";
import ReportPage from "./pages/ReportPage";
import LabelsPage from "./pages/LabelsPage";
import Header from "./components/Header";

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setProfile(undefined); return; }
    setError("");
    api<{ profile: Profile | null }>("/me")
      .then((r) => setProfile(r.profile))
      .catch((e) => setError(e.message));
  }, [session]);

  if (!configured)
    return <main className="center"><div className="panel"><h1>Falta configurar</h1>
      <p>Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env (o en Vercel) y vuelve a iniciar la app.</p></div></main>;
  if (session === undefined) return <main className="center"><p className="muted">Cargando…</p></main>;
  if (!session) return <AuthPage />;
  if (error) return <main className="center"><div className="panel"><h1>No se pudo conectar con el servidor</h1><p>{error}</p>
    <button className="btn" onClick={() => window.location.reload()}>Reintentar</button></div></main>;
  if (profile === undefined) return <main className="center"><p className="muted">Cargando tu clínica…</p></main>;
  if (profile === null) return <Onboarding onDone={setProfile} />;

  return (
    <>
      <Header clinic={profile.clinics.name} name={profile.full_name} />
      <main className="page">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <Routes location={location}>
              <Route path="/" element={<Home profile={profile} />} />
              <Route path="/e/:code" element={<EquipmentPage />} />
              <Route path="/new" element={<NewEquipment />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/labels" element={<LabelsPage />} />
              <Route path="/clinic" element={<ClinicPage profile={profile} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  );
}
