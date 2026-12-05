import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Shell } from "./components/Shell";
import { Landing } from "./pages/Landing";
import { NotFound } from "./pages/NotFound";
import "./styles.css";

/** Pages other than the home page load on first visit, so the home page ships less JavaScript. */
const page = (load: () => Promise<{ Component: () => React.ReactNode }>) => ({ lazy: load });

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: "/", element: <Landing /> },
      { path: "/register", ...page(() => import("./pages/Register").then((m) => ({ Component: m.Register }))) },
      { path: "/submit", ...page(() => import("./pages/Submit").then((m) => ({ Component: m.Submit }))) },
      { path: "/join/:code", ...page(() => import("./pages/Join").then((m) => ({ Component: m.Join }))) },
      { path: "/admin", ...page(() => import("./pages/Review").then((m) => ({ Component: m.Review }))) },
      { path: "/auth/done", ...page(() => import("./pages/AuthDone").then((m) => ({ Component: m.AuthDone }))) },
      { path: "/privacy", ...page(() => import("./pages/Privacy").then((m) => ({ Component: m.Privacy }))) },
      // Already in the main bundle (other pages use it), so it loads eagerly.
      { path: "*", Component: NotFound },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
