import { Navigate, Route, Routes } from "react-router";

import { useAuth } from "./auth";
import { Layout } from "./Layout";
import { navigationFor } from "./navigation";
import { LoginPage } from "./pages/LoginPage";
import { NoAccessPage } from "./pages/NoAccessPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

export default function App() {
  const { session } = useAuth();

  if (session.state === "loading") {
    return (
      <p role="status" className="p-6 text-muted">
        Nalagam …
      </p>
    );
  }
  if (session.state === "error") {
    return (
      <p role="alert" className="p-6 text-danger">
        {session.message}
      </p>
    );
  }
  if (session.state === "signedOut") return <LoginPage />;

  const items = navigationFor(session.roles);
  if (items.length === 0) return <NoAccessPage />;

  return (
    <Routes>
      <Route element={<Layout items={items} />}>
        <Route index element={<Navigate to={items[0].to} replace />} />
        {items.map((item) => (
          <Route key={item.to} path={item.to} element={<PlaceholderPage title={item.label} />} />
        ))}
        <Route path="*" element={<Navigate to={items[0].to} replace />} />
      </Route>
    </Routes>
  );
}
