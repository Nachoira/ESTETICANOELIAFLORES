"use client";
// Mensaje breve ("Guardado") que aparece abajo y se va solo.
import { createContext, useCallback, useContext, useRef, useState } from "react";

const Ctx = createContext<(m: string) => void>(() => {});
export const useAviso = () => useContext(Ctx);

export function AvisoProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const t = useRef<ReturnType<typeof setTimeout>>();
  const avisar = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(t.current);
    t.current = setTimeout(() => setMsg(null), 2800);
  }, []);
  return (
    <Ctx.Provider value={avisar}>
      {children}
      {msg && <div role="status" className="fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-2xl" style={{ animation: "fadeUp .25s ease-out" }}>{msg}</div>}
    </Ctx.Provider>
  );
}
