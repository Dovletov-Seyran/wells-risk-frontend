import { useEffect } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { Outlet, useLocation } from "react-router-dom";
import { TabBar } from "./components/TabBar";
import { ROUTES } from "./Routes";
import { loadCriteria, loadCriterionFeed } from "./store/criteriaSlice";
import { useApiLoading, useAppDispatch, useAppSelector } from "./store/store";
import "./MobileApp.css";

export const AppLayout = () => {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.physician.token);
  const physicianError = useAppSelector((state) => state.physician.error);
  const loading = useApiLoading();
  const feedSessionId = useAppSelector((state) => state.criteria.feedSessionId);
  const viewingFeed = useLocation().pathname.startsWith(ROUTES.FEED);

  useEffect(() => {
    const request = dispatch(loadCriteria());
    return () => request.abort();
  }, [dispatch, token]);

  useEffect(() => {
    if (viewingFeed || feedSessionId) return;
    const request = dispatch(loadCriterionFeed(undefined));
    return () => request.abort();
  }, [dispatch, viewingFeed, feedSessionId]);

  return (
    <div className="appShell">
      <main className="appContent" aria-busy={loading}>
        {token && physicianError && <Alert variant="danger" className="m-3">{physicianError}</Alert>}
        <fieldset disabled={loading}>
          <Outlet />
        </fieldset>
      </main>
      <TabBar />
      {loading && (
        <div className="apiLoading" role="status">
          <Spinner animation="border" />
          <span className="visually-hidden">Загрузка</span>
        </div>
      )}
    </div>
  );
};
