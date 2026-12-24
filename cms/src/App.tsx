import { type ReactElement, Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router";

import { useAuth } from "./auth";
import { Layout } from "./Layout";
import { LoadState } from "./components/ui";
import { navigationFor } from "./navigation";
import { CustomerEditPage } from "./pages/CustomerEditPage";
import { CustomersPage } from "./pages/CustomersPage";
import { LoginPage } from "./pages/LoginPage";
import { NewsListPage } from "./pages/NewsListPage";
import { NoAccessPage } from "./pages/NoAccessPage";
import { PagesListPage } from "./pages/PagesListPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SheetEditPage } from "./pages/SheetEditPage";
import { SheetPrintPage } from "./pages/SheetPrintPage";
import { SheetsPage } from "./pages/SheetsPage";
import { VehicleEditPage } from "./pages/VehicleEditPage";
import { VehiclesPage } from "./pages/VehiclesPage";

// The text editor is large; it is loaded only when a text is edited.
const NewsEditPage = lazy(() => import("./pages/NewsEditPage"));
const PageEditPage = lazy(() => import("./pages/PageEditPage"));

/** Screens of the sections that are built; the others still show a placeholder. */
const SCREENS: Record<string, { list: ReactElement; edit?: ReactElement; print?: ReactElement }> = {
  "/nalogi": { list: <SheetsPage />, edit: <SheetEditPage />, print: <SheetPrintPage /> },
  "/stranke": { list: <CustomersPage />, edit: <CustomerEditPage /> },
  "/vozila": { list: <VehiclesPage />, edit: <VehicleEditPage /> },
  "/novice": { list: <NewsListPage />, edit: <NewsEditPage /> },
  "/strani": { list: <PagesListPage />, edit: <PageEditPage /> },
  "/nastavitve": { list: <SettingsPage /> },
};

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
        {items.map((item) => {
          const screen = SCREENS[item.to];
          return (
            <Route key={item.to} path={item.to}>
              <Route index element={screen?.list ?? <PlaceholderPage title={item.label} />} />
              {screen?.edit ? (
                <Route
                  path=":id"
                  element={
                    <Suspense fallback={<LoadState state="loading" />}>{screen.edit}</Suspense>
                  }
                />
              ) : null}
              {screen?.print ? <Route path=":id/natisni" element={screen.print} /> : null}
            </Route>
          );
        })}
        <Route path="*" element={<Navigate to={items[0].to} replace />} />
      </Route>
    </Routes>
  );
}
