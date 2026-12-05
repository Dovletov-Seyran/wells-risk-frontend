import "./CriterionFeedPage.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  criterionMediaURL,
  defaultCriterionImage,
  defaultCriterionVideo,
  formatPoints,
  type WellsCriterion,
} from "../modules/criteria";
import { ROUTES } from "../Routes";
import { loadCriterionFeed, setCriterionLike } from "../store/criteriaSlice";
import { useAppDispatch, useAppSelector } from "../store/store";

export const CriterionFeedPage = () => {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const nextCriterionId = useRef<number | undefined>(undefined);
  const token = useAppSelector((state) => state.physician.token);
  const { criterion, feedError, feedRequestId } = useAppSelector((state) => state.criteria);
  const criterionId = id === undefined ? undefined : Number(id);

  useEffect(() => {
    if (nextCriterionId.current !== undefined && nextCriterionId.current === criterionId) {
      nextCriterionId.current = undefined;
      return;
    }
    const request = dispatch(loadCriterionFeed({ criterionId }));
    return () => request.abort();
  }, [dispatch, criterionId, token]);

  const handleNext = async () => {
    if (!criterion) return;
    const result = await dispatch(loadCriterionFeed({
      criterionId: criterion.criterion_id,
      next: true,
    }));
    if (loadCriterionFeed.fulfilled.match(result) && result.payload.criterion) {
      const nextId = result.payload.criterion.criterion_id;
      if (nextId !== criterionId) {
        nextCriterionId.current = nextId;
        navigate(`${ROUTES.FEED}/${nextId}`);
      }
    }
  };

  if (feedError) return <div className="feedEmpty" role="alert">Не удалось загрузить критерий.</div>;
  if (feedRequestId) return null;
  if (!criterion) return <div className="feedEmpty">Критерий не найден</div>;

  return <CriterionFeed key={criterion.criterion_id} criterion={criterion} onNext={handleNext} canLike={!!token} />;
};

interface CriterionFeedProps {
  criterion: WellsCriterion;
  onNext: () => void;
  canLike: boolean;
}

function CriterionFeed({ criterion, onNext, canLike }: CriterionFeedProps) {
  const [expanded, setExpanded] = useState(false);
  const [likeError, setLikeError] = useState(false);
  const dispatch = useAppDispatch();
  const liked = criterion.is_liked === 1;

  const handleLike = async () => {
    setLikeError(false);
    try {
      await dispatch(setCriterionLike({ id: criterion.criterion_id, value: liked ? 0 : 1 })).unwrap();
    } catch {
      setLikeError(true);
    }
  };

  const heart = (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21s-8-4.6-8-10a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 11c0 5.4-8 10-8 10z" />
    </svg>
  );

  return (
    <div className="feedPage">
      <video
        className="feedVideo"
        src={criterionMediaURL(criterion.video_url) || defaultCriterionVideo}
        poster={criterionMediaURL(criterion.image_url) || defaultCriterionImage}
        autoPlay
        loop
        muted
        playsInline
      />

      <div className="feedShade" />

      <div className="feedOverlay">
        <aside className="feedSide glassSurface">
          <div className="feedParam">
            <span className="feedParamValue">{formatPoints(criterion.wells_points)}</span>
            <span className="feedLabel">баллов</span>
          </div>

          <div className="feedParam">
            <span className="feedIcon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 12h6M9 16h6M9 8h6M5 3h14v18H5z" strokeLinecap="round" />
              </svg>
            </span>
            <span className="feedLabel">{criterion.criterion_group}</span>
          </div>

          <div className="feedParam">
            {canLike ? (
              <button
                type="button"
                className="feedIcon feedLike"
                onClick={handleLike}
                aria-label="Лайк"
                aria-pressed={liked}
              >
                {heart}
              </button>
            ) : (
              <span className="feedIcon">{heart}</span>
            )}
            <span className="feedLabel">{criterion.like_count}</span>
          </div>

          <button
            type="button"
            className="feedNext"
            onClick={onNext}
            title="Следующий критерий"
            aria-label="Следующий критерий"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </aside>

        <div className="feedBottom glassSurface">
          {likeError && <p role="alert">Не удалось обновить лайк.</p>}
          <h1 className="feedName">{criterion.criterion_name}</h1>
          {expanded && <p className="feedDescription">{criterion.short_description}</p>}
          <button type="button" className="feedMore" onClick={() => setExpanded((state) => !state)}>
            {expanded ? "Меньше" : "Больше"}
          </button>
        </div>
      </div>
    </div>
  );
}
