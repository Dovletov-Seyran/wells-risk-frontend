import "./CriteriaTilesPage.css";
import { useState } from "react";
import { Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { PointsFilter } from "../components/PointsFilter";
import { Pagination } from "../components/Pagination/Pagination";
import { CriterionCard } from "../components/CriterionCard";
import { ROUTES } from "../Routes";
import { applyMinPoints, deleteCriterion, loadCriteria, setCurrentPage, setMinPoints } from "../store/criteriaSlice";
import { useApiLoading, useAppDispatch, useAppSelector } from "../store/store";

const CriteriaTilesPage = () => {
  const { criteria, minPoints, listError, listRequestId, currentPage, totalPages } = useAppSelector((state) => state.criteria);
  const loading = useApiLoading();
  const token = useAppSelector((state) => state.physician.token);
  const [deleteError, setDeleteError] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleSearch = () => {
    dispatch(applyMinPoints());
    void dispatch(loadCriteria());
  };

  const handlePageChange = (page: number) => {
    dispatch(setCurrentPage(page));
    void dispatch(loadCriteria());
    window.scrollTo({ top: 0 });
  };

  const handleDelete = async (id: number) => {
    setDeleteError(false);
    try {
      await dispatch(deleteCriterion(id)).unwrap();
      void dispatch(loadCriteria());
    } catch {
      setDeleteError(true);
    }
  };

  return (
    <div className="tilesPage">
      <header className="tilesHeader">
        <h1 className="tilesTitle">Шкала Уэллса</h1>
        <p className="tilesSubtitle">Справочник клинических критериев ТГВ и ТЭЛА</p>
      </header>

      <PointsFilter
        value={minPoints}
        setValue={(value) => dispatch(setMinPoints(value))}
        onSubmit={handleSearch}
      />

      {deleteError && <Alert variant="danger" className="mx-3">Не удалось удалить критерий.</Alert>}
      {listError ? (
        <Alert variant="danger" className="mx-3">Не удалось загрузить критерии.</Alert>
      ) : (
        <>
          {!criteria.length && !listRequestId && (
            <div className="tilesEmpty">Критерии с таким весом не найдены</div>
          )}
          <div className="tilesList">
            {criteria.map((criterion) => (
              <CriterionCard
                key={criterion.criterion_id}
                {...criterion}
                onClick={() => navigate(`${ROUTES.FEED}/${criterion.criterion_id}`)}
                onDelete={token && criterion.is_mine === 1 ? () => handleDelete(criterion.criterion_id) : undefined}
              />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            disabled={loading}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
};

export default CriteriaTilesPage;
