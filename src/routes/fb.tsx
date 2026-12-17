import type { RouteObject } from "react-router";
import FBOverview from "@/pages/fb/Overview";
import Admissions from "@/pages/fb/Admissions";
import CohortSessions from "@/pages/fb/Sessions";
import Students from "@/pages/fb/Students";
import Student360 from "@/pages/fb/Student360";
import Projects from "@/pages/fb/Projects";
import Internships from "@/pages/fb/Internships";
import { Clients, FBAttendance, Pathways } from "@/pages/fb/FBPages";
import { Career, Mentorship, Portfolios } from "@/pages/fb/FBMore";
import { FBReports, Graduation } from "@/pages/fb/FBMore2";
import { ExecRedirect, ForExec } from "@/pages/exec/ExecSwitch";
import { ExecCohortProfile, ExecFBOverview } from "@/pages/exec/Cohorts";

/* Co-founders navigate Future Builders by cohort, with aggregated figures only (students are minors). */
const toCohort = (note: string, el: React.ReactNode, id = "fbc-2", tab?: string) => <ExecRedirect to={`/future-builders/cohorts/${id}${tab ? `?tab=${tab}` : ""}`} note={note} other={el} />;

export const fbRoutes: RouteObject[] = [
  { path: "future-builders", element: <ForExec exec={<ExecFBOverview />} other={<FBOverview />} /> },
  { path: "future-builders/admissions", element: toCohort("Admissions", <Admissions />, "fbc-3") },
  { path: "future-builders/cohorts", element: <ForExec exec={<ExecFBOverview />} other={<CohortSessions />} /> },
  { path: "future-builders/students", element: toCohort("Student figures", <Students />) },
  { path: "future-builders/students/:id", element: toCohort("Student figures", <Student360 />) },
  { path: "future-builders/attendance", element: toCohort("Attendance", <FBAttendance />, "fbc-2", "attendance") },
  { path: "future-builders/pathways", element: toCohort("Pathways and teams", <Pathways />, "fbc-2", "pathways") },
  { path: "future-builders/projects", element: toCohort("Projects", <Projects />, "fbc-2", "projects") },
  { path: "future-builders/clients", element: toCohort("Client partners", <Clients />, "fbc-2", "projects") },
  { path: "future-builders/portfolios", element: toCohort("Portfolios", <Portfolios />, "fbc-2", "results") },
  { path: "future-builders/career", element: toCohort("Career readiness", <Career />, "fbc-2", "results") },
  { path: "future-builders/mentorship", element: toCohort("Mentorship", <Mentorship />, "fbc-2", "support") },
  { path: "future-builders/internships", element: toCohort("Internships", <Internships />, "fbc-2", "internships") },
  { path: "future-builders/graduation", element: toCohort("Graduation and alumni", <Graduation />, "fbc-1", "results") },
  { path: "future-builders/reports", element: <FBReports /> },
  { path: "future-builders/cohorts/:id", element: <ForExec exec={<ExecCohortProfile />} other={<CohortSessions />} /> },
];
