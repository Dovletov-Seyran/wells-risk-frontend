import "./TabBar.css";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutPhysician } from "../api/physiciansApi";
import { ROUTES, ROUTE_LABELS } from "../Routes";
import {
  physicianLoggedOut,
  physicianRequestFailed,
  physicianRequestStarted,
} from "../store/physicianSlice";
import { useApiLoading, useAppDispatch, useAppSelector } from "../store/store";

export const TabBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const firstId = useAppSelector((state) => state.criteria.criteria[0]?.criterion_id);
  const token = useAppSelector((state) => state.physician.token);
  const loading = useApiLoading();

  const activeClass = (active: boolean) => `tabBarItem ${active ? "tabBarItemActive" : ""}`;

  const handlePhysician = async () => {
    if (!token) {
      navigate(ROUTES.LOGIN);
      return;
    }

    dispatch(physicianRequestStarted());
    try {
      await logoutPhysician(token);
      dispatch(physicianLoggedOut());
      navigate(ROUTES.TILES);
    } catch {
      dispatch(physicianRequestFailed("Не удалось выйти. Повторите запрос."));
    }
  };

  return (
    <nav className="tabBar">
      <button
        type="button"
        className={activeClass(location.pathname.startsWith(ROUTES.FEED))}
        onClick={() => navigate(firstId === undefined ? ROUTES.FEED : `${ROUTES.FEED}/${firstId}`)}
        disabled={loading}
      >
        <span className="tabBarIcon">▶</span>
        {ROUTE_LABELS.FEED}
      </button>
      <button
        type="button"
        className={activeClass(location.pathname === ROUTES.DRAFT)}
        onClick={() => navigate(ROUTES.DRAFT)}
        disabled={loading || !token}
      >
        <span className="tabBarIcon">＋</span>
        {ROUTE_LABELS.DRAFT}
      </button>
      <button
        type="button"
        className={activeClass(location.pathname === ROUTES.TILES)}
        onClick={() => navigate(ROUTES.TILES)}
        disabled={loading}
      >
        <span className="tabBarIcon">▦</span>
        {ROUTE_LABELS.TILES}
      </button>
      <button
        type="button"
        className={activeClass(location.pathname === ROUTES.LOGIN)}
        onClick={handlePhysician}
        disabled={loading}
      >
        <span className="tabBarIcon">⇥</span>
        {token ? "Выход" : ROUTE_LABELS.LOGIN}
      </button>
    </nav>
  );
};
