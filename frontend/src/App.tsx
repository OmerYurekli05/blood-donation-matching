import { createBrowserRouter, RouterProvider } from "react-router";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Register from "@/pages/Register";
import CreateRequest from "@/pages/CreateRequest";
import RequestDetail from "@/pages/RequestDetail";

const router = createBrowserRouter([
  {
    element: <Layout />, // Layout includes NavBar
    children: [
      { path: "/", element: <Home /> },
      { path: "/register", element: <Register /> },
      { path: "/requests/new", element: <CreateRequest /> },
      { path: "/requests/:id", element: <RequestDetail /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}