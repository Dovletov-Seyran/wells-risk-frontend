import { configureStore } from "@reduxjs/toolkit";
import { useEffect, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import { Provider, useDispatch, useSelector } from "react-redux";
import { HashRouter, Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { CriterionCard } from "../components/CriterionCard";
import { PointsFilter } from "../components/PointsFilter";
import { defaultCriterionImage, formatPoints, MIN_WELLS_POINTS } from "../modules/criteria";
import catalogReducer, { clearSearch, loadCatalog, searchCatalog, TOP_K } from "./catalogSlice";
import { nativeMediaURL } from "./nativeApi";
import "../MobileApp.css";
import "../pages/CriteriaTilesPage.css";
import "./NativeApp.css";

const store = configureStore({ reducer: { catalog: catalogReducer } });
const useCatalogDispatch = useDispatch.withTypes<typeof store.dispatch>();
const useCatalogSelector = useSelector.withTypes<ReturnType<typeof store.getState>>();

function CatalogPage({ minPoints, applyPoints }: { minPoints: number; applyPoints: (points: number) => void }) {
  const [points, setPoints] = useState(minPoints);
  const { criteria, matches, loading, searching, catalogError, searchError } = useCatalogSelector(
    (state) => state.catalog,
  );
  const dispatch = useCatalogDispatch();
  const navigate = useNavigate();

  const filtered = criteria.filter((criterion) => criterion.wells_points >= minPoints);
  const byId = new Map(filtered.map((criterion) => [criterion.criterion_id, criterion]));
  const visible = matches === null ? filtered : matches.flatMap((id) => byId.get(id) ?? []).slice(0, TOP_K);
  const busy = loading || searching;

  return (
    <>
      <header className="tilesHeader">
        <h1 className="tilesTitle">Шкала Уэллса</h1>
        <p className="tilesSubtitle">Справочник клинических критериев ТГВ и ТЭЛА</p>
      </header>
      <fieldset disabled={busy}>
        <PointsFilter value={points} setValue={setPoints} onSubmit={() => applyPoints(points)} />
        <div className="nativeControls glassSurface">
          <Form.Group controlId="criterionImage">
            <Form.Label>Поиск по изображению</Form.Label>
            <Form.Control
              type="file"
              accept="image/*"
              disabled={!criteria.length}
              onChange={(event) => {
                const input = event.currentTarget as HTMLInputElement;
                const file = input.files?.[0];
                input.value = "";
                if (file) void dispatch(searchCatalog(file));
              }}
            />
          </Form.Group>
          <div className="nativeActions">
            <Button variant="outline-primary" onClick={() => void dispatch(loadCatalog())}>Обновить</Button>
            {matches !== null && (
              <Button variant="outline-primary" onClick={() => dispatch(clearSearch())}>Сбросить поиск</Button>
            )}
          </div>
        </div>
      </fieldset>
      {busy && (
        <p className="nativeStatus" role="status">
          <Spinner animation="border" size="sm" />
          {searching ? " Поиск совпадений…" : " Загрузка критериев…"}
        </p>
      )}
      {catalogError && <Alert variant="danger" className="m-3">Каталог недоступен. Проверьте адрес сервера и обновите список.</Alert>}
      {searchError && <Alert variant="danger" className="m-3">Поиск не выполнен. Проверьте формат файла и доступ к модели.</Alert>}
      {!busy && !catalogError && visible.length === 0 && (
        <p className="tilesEmpty">{matches === null ? "Критерии не найдены" : "Похожие критерии не найдены"}</p>
      )}
      <div className="tilesList">
        {visible.map((criterion) => (
          <CriterionCard
            key={criterion.criterion_id}
            {...criterion}
            image_url={nativeMediaURL(criterion.image_url)}
            onClick={() => navigate(`/criteria/${criterion.criterion_id}`)}
          />
        ))}
      </div>
    </>
  );
}

function CriterionDetails() {
  const { id } = useParams();
  const { criteria, loading } = useCatalogSelector((state) => state.catalog);
  const criterion = criteria.find((entry) => String(entry.criterion_id) === id);
  return (
    <section className="nativeDetails">
      <Link to="/" className="btn btn-outline-primary">К списку</Link>
      {loading ? <p role="status">Загрузка критерия…</p> : criterion ? (
        <>
          <h1>{criterion.criterion_name}</h1>
          <img src={nativeMediaURL(criterion.image_url) || defaultCriterionImage} alt={criterion.criterion_name} />
          <p className="nativeDetailsPoints">{formatPoints(criterion.wells_points)} балла · {criterion.criterion_group}</p>
          <p>{criterion.short_description}</p>
        </>
      ) : <p role="status">Критерий не найден</p>}
    </section>
  );
}

function NativeRoutes() {
  const dispatch = useCatalogDispatch();
  const [minPoints, setMinPoints] = useState(MIN_WELLS_POINTS);
  useEffect(() => { void dispatch(loadCatalog()); }, [dispatch]);

  return (
    <main className="appShell nativeShell">
      <Routes>
        <Route path="/" element={<CatalogPage minPoints={minPoints} applyPoints={setMinPoints} />} />
        <Route path="/criteria/:id" element={<CriterionDetails />} />
      </Routes>
    </main>
  );
}

export default function NativeApp() {
  return (
    <Provider store={store}>
      <HashRouter><NativeRoutes /></HashRouter>
    </Provider>
  );
}
