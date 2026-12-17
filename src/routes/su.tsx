import type { RouteObject } from "react-router";
import SUOverview from "@/pages/su/Overview";
import Schools from "@/pages/su/Schools";
import SchoolProfile from "@/pages/su/SchoolProfile";
import { ClassDetail, ClassesList } from "@/pages/su/Classes";
import TeachingFellows from "@/pages/su/TeachingFellows";
import Training from "@/pages/su/Training";
import Visits from "@/pages/su/Visits";
import SUReports from "@/pages/su/Reports";
import { FieldActivities, FollowUps, TeamAssignments, Trainers } from "@/pages/su/SUOther";
import { ExecRedirect, ForExec } from "@/pages/exec/ExecSwitch";
import { ExecSUOverview, SchoolsDirectory } from "@/pages/exec/Programs";
import { ExecSchoolProfile } from "@/pages/exec/SchoolProfile";

/* Co-founders navigate School Upskilling by school: operational lists redirect to the schools directory. */
const toSchools = (note: string, el: React.ReactNode) => <ExecRedirect to="/school-upskilling/schools" note={note} other={el} />;

export const suRoutes: RouteObject[] = [
  { path: "school-upskilling", element: <ForExec exec={<ExecSUOverview />} other={<SUOverview />} /> },
  { path: "school-upskilling/schools", element: <ForExec exec={<SchoolsDirectory />} other={<Schools />} /> },
  { path: "school-upskilling/schools/:id", element: <ForExec exec={<ExecSchoolProfile />} other={<SchoolProfile />} /> },
  { path: "school-upskilling/classes", element: toSchools("Classes and rosters", <ClassesList />) },
  { path: "school-upskilling/classes/:id", element: <ClassDetail /> },
  { path: "school-upskilling/teaching-fellows", element: <TeachingFellows /> },
  { path: "school-upskilling/teaching-fellows/:sub", element: <TeachingFellows /> },
  { path: "school-upskilling/trainers", element: toSchools("Trainers and assignments", <Trainers />) },
  { path: "school-upskilling/training", element: <ExecRedirect to="/school-upskilling/teaching-fellows" note="Training sessions" other={<Training />} /> },
  { path: "school-upskilling/visits", element: toSchools("Visits and observations", <Visits />) },
  { path: "school-upskilling/follow-ups", element: toSchools("Follow-ups and coaching", <FollowUps program="SU" />) },
  { path: "school-upskilling/field-activities", element: toSchools("Field activities", <FieldActivities />) },
  { path: "school-upskilling/team", element: toSchools("Team assignments", <TeamAssignments />) },
  { path: "school-upskilling/reports", element: <SUReports /> },
];
