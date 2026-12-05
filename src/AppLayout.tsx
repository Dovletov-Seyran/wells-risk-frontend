import { useEffect } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { Outlet } from "react-router-dom";
import { TabBar } from "./components/TabBar";
import { loadCriteria } from "./store/criteriaSlice";
import { useApiLoading, useAppDispatch, useAppSelector } from "./store/store";
import "./MobileApp.css";

export const AppLayout = () => {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.physician.token);
  const physicianError = useAppSelector((state) => state.physician.error);
  const loading = useApiLoading();

  useEffect(() => {
    const request = dispatch(loadCriteria());
    return () => request.abort();
  }, [dispatch, token]);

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
