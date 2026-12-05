import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./AppLayout";
import { ROUTES } from "./Routes";
import CriteriaTilesPage from "./pages/CriteriaTilesPage";
import { CriterionFeedPage } from "./pages/CriterionFeedPage";
import { CriterionDraftPage } from "./pages/CriterionDraftPage";
import { PhysicianLoginPage } from "./pages/PhysicianLoginPage";

function App() {
  const pages = import.meta.env.MODE === "pages";
  const Router = pages ? HashRouter : BrowserRouter;
  return (
    <Router>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to={ROUTES.TILES} replace />} />
          <Route path={ROUTES.TILES} element={<CriteriaTilesPage />} />
          <Route path={`${ROUTES.FEED}/:id?`} element={<CriterionFeedPage />} />
          {!pages && <Route path={ROUTES.DRAFT} element={<CriterionDraftPage />} />}
          {!pages && <Route path={ROUTES.LOGIN} element={<PhysicianLoginPage />} />}
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
