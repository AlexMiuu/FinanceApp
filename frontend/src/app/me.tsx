import { createContext, useContext, type ReactNode } from "react"

/** The signed-in person, as far as the screens need to know them. */
export interface Me {
  name: string
  email: string
}

const MeContext = createContext<Me | null>(null)

export function MeProvider({ me, children }: { me: Me; children: ReactNode }) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>
}

export function useMe(): Me {
  const ctx = useContext(MeContext)
  if (!ctx) throw new Error("useMe must be used inside MeProvider")
  return ctx
}
