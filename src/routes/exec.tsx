import type { RouteObject } from "react-router";
import { ExecOverview } from "@/pages/exec/Overview";
import { DecisionDetail, DecisionsList } from "@/pages/exec/Decisions";
import { ProgramsImpact } from "@/pages/exec/Programs";
import { SchoolRedirect } from "@/pages/exec/ExecSwitch";
import { Priorities } from "@/pages/exec/Priorities";
import { ProjectDetail, ProjectsPortfolio, TeamsWorkload } from "@/pages/exec/Organization";
import { Risks } from "@/pages/exec/Risks";
import { MeetingDetail, MeetingsList } from "@/pages/exec/Meetings";
import { ReportDetail, ReportsLibrary } from "@/pages/exec/Reports";

export const execRoutes: RouteObject[] = [
  { path: "executive", element: <ExecOverview /> },
  { path: "executive/decisions", element: <DecisionsList /> },
  { path: "executive/decisions/:id", element: <DecisionDetail /> },
  { path: "executive/programs", element: <ProgramsImpact /> },
  { path: "executive/schools", element: <SchoolRedirect /> },
  { path: "executive/schools/:id", element: <SchoolRedirect /> },
  { path: "executive/priorities", element: <Priorities /> },
  { path: "executive/teams", element: <TeamsWorkload /> },
  { path: "executive/projects", element: <ProjectsPortfolio /> },
  { path: "executive/projects/:id", element: <ProjectDetail /> },
  { path: "executive/risks", element: <Risks /> },
  { path: "executive/meetings", element: <MeetingsList /> },
  { path: "executive/meetings/:id", element: <MeetingDetail /> },
  { path: "executive/reports", element: <ReportsLibrary /> },
  { path: "executive/reports/:id", element: <ReportDetail /> },
];
