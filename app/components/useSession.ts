"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/app/utils/supabaseClient";

export function useSession() {
  const [account, setAccount] = useState("/login");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    let active = true;
    async function updateSession(session: Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]) {
      if (!active) return;
      setLoggedIn(!!session);
      setAccount(session ? "/account" : "/login");
      setEmail(session?.user?.email || "");
      if (!session) { setIsAdmin(false); return; }
      try {
        const response = await fetch("/api/admin/session", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
        if (active) setIsAdmin(response.ok);
      } catch { if (active) setIsAdmin(false); }
    }
    void supabase.auth.getSession().then(({ data }) => updateSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { void updateSession(session); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  return { account, email, isAdmin, loggedIn };
}
