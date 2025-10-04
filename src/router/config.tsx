
import type { RouteObject } from "react-router-dom";
import NotFound from "../pages/NotFound";
import Home from "../pages/home/page";
import KalendarzInstruktora from "../pages/kalendarz-instruktora/page";
import KalendarzPlac from "../pages/kalendarz-plac/page";
import AdminPanel from "../pages/admin/page";
import Kursanci from "../pages/kursanci/page";
import InstructorPanel from '../pages/panel-instruktora/page';

const routes: RouteObject[] = [
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/kalendarz-instruktora",
    element: <KalendarzInstruktora />,
  },
  {
    path: "/kalendarz-plac",
    element: <KalendarzPlac />,
  },
  {
    path: "/kursanci",
    element: <Kursanci />,
  },
  {
    path: "/admin",
    element: <AdminPanel />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
  {
    path: '/panel-instruktora',
    element: <InstructorPanel />
  },
];

export default routes;
