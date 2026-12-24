import { type ReactElement, Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";

import { useAuth } from "./auth";
import { Layout } from "./Layout";
import { LoadState, secondaryButton } from "./components/ui";
import { navigationFor } from "./navigation";
import { CataloguePage } from "./pages/CataloguePage";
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
    return <Starting />;
  }
  if (session.state === "error") {
    return (
      <div className="p-6">
        <p role="alert" className="mb-4 text-danger">
          {session.message}
        </p>
        <ReloadButton />
      </div>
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
        {session.roles.includes("admin") ? (
          <Route path="/vozila/sifrant" element={<CataloguePage />} />
        ) : null}
        <Route path="*" element={<Navigate to={items[0].to} replace />} />
      </Route>
    </Routes>
  );
}

/** Shown while the sign-in is checked; offers a way out if that takes unusually long. */
function Starting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="p-6">
      <p role="status" className="mb-4 text-muted">
        {slow ? "Nalaganje traja dlje kot običajno." : "Nalagam …"}
      </p>
      {slow ? <ReloadButton /> : null}
    </div>
  );
}

function ReloadButton() {
  return (
    <button type="button" onClick={() => window.location.reload()} className={secondaryButton}>
      Poskusi znova
    </button>
  );
}
