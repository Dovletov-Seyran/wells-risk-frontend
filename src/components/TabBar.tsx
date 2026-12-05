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
    <nav className="tabBar glassSurface" aria-label="Основная навигация">
      <button
        type="button"
        className="tabBarItem"
        aria-current={location.pathname.startsWith(ROUTES.FEED) ? "page" : undefined}
        onClick={() => navigate(firstId === undefined ? ROUTES.FEED : `${ROUTES.FEED}/${firstId}`)}
        disabled={loading}
      >
        <span className="tabBarIcon tabBarIconFeed" aria-hidden="true" />
        {ROUTE_LABELS.FEED}
      </button>
      <button
        type="button"
        className="tabBarItem"
        aria-current={location.pathname === ROUTES.DRAFT ? "page" : undefined}
        onClick={() => navigate(ROUTES.DRAFT)}
        disabled={loading || !token}
      >
        <span className="tabBarIcon tabBarIconDraft" aria-hidden="true" />
        {ROUTE_LABELS.DRAFT}
      </button>
      <button
        type="button"
        className="tabBarItem"
        aria-current={location.pathname === ROUTES.TILES ? "page" : undefined}
        onClick={() => navigate(ROUTES.TILES)}
        disabled={loading}
      >
        <span className="tabBarIcon tabBarIconTiles" aria-hidden="true" />
        {ROUTE_LABELS.TILES}
      </button>
      <button
        type="button"
        className="tabBarItem"
        aria-current={location.pathname === ROUTES.LOGIN ? "page" : undefined}
        onClick={handlePhysician}
        disabled={loading}
      >
        <span className="tabBarIcon tabBarIconPhysician" aria-hidden="true" />
        {token ? "Выход" : ROUTE_LABELS.LOGIN}
      </button>
    </nav>
  );
};
