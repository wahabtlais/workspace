import type { ReactNode } from "react";
import { Navigate, useParams } from "react-router";
import { usePersona } from "@/store/hooks";

/** Same URL, different experience: co-founders get the entity-centred leadership view, program teams keep their operational page. */
export function ForExec({ exec, other }: { exec: ReactNode; other: ReactNode }) {
  return <>{usePersona().role === "exec" ? exec : other}</>;
}

/**
 * Operational lists (classes, visits, students…) are not co-founder entry points. For co-founders they redirect to the
 * entity that holds that information, with a short note explaining where it went. Everyone else sees the page unchanged.
 */
export function ExecRedirect({ to, note, other }: { to: string; note: string; other: ReactNode }) {
  const persona = usePersona();
  return persona.role === "exec" ? <Navigate to={to} replace state={{ moved: note }} /> : <>{other}</>;
}

/** Old leadership URLs that now live under the program (kept so earlier links keep working). */
export function SchoolRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? `/school-upskilling/schools/${id}` : "/school-upskilling/schools"} replace />;
}
