import { createBrowserRouter, RouterProvider } from "react-router";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Privacy from "@/pages/Privacy";
import CreateRequest from "@/pages/CreateRequest";
import RequestDetail from "@/pages/RequestDetail";
import MyRequests from "@/pages/MyRequests";
import DonorDashboard from "@/pages/DonorDashboard";
import RespondConfirm from "@/pages/RespondConfirm";
import RespondResult from "@/pages/RespondResult";
import Admin from "@/pages/Admin";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/privacy", element: <Privacy /> },
      { path: "/respond", element: <RespondResult /> },
      { path: "/respond/confirm", element: <RespondConfirm /> },
      {
        element: <ProtectedRoute allowedRoles={["requester"]} />,
        children: [
          { path: "/requests", element: <MyRequests /> },
          { path: "/requests/new", element: <CreateRequest /> },
          { path: "/requests/:id", element: <RequestDetail /> },
        ],
      },
      {
        element: <ProtectedRoute allowedRoles={["donor"]} />,
        children: [{ path: "/donor", element: <DonorDashboard /> }],
      },
      {
        element: <ProtectedRoute allowedRoles={["admin"]} />,
        children: [{ path: "/admin", element: <Admin /> }],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
