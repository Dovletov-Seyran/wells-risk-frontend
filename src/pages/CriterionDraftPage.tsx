import { useEffect, useState, type SubmitEvent } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { Navigate, useNavigate } from "react-router-dom";
import { MAX_WELLS_POINTS, MIN_WELLS_POINTS, type WellsCriterion } from "../modules/criteria";
import { ROUTES } from "../Routes";
import { createCriterionDraft, loadCriteria, loadCriterionDraft, publishCriterion } from "../store/criteriaSlice";
import { useAppDispatch, useAppSelector } from "../store/store";

export const CriterionDraftPage = () => {
  const token = useAppSelector((state) => state.physician.token);
  return token ? <CriterionDraft /> : <Navigate to={ROUTES.LOGIN} replace />;
};

function CriterionDraft() {
  const [draft, setDraft] = useState<WellsCriterion>();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const request = dispatch(loadCriterionDraft());
    void request.then((action) => {
      if (loadCriterionDraft.fulfilled.match(action)) {
        setDraft(action.payload ?? undefined);
        setLoaded(true);
      } else if (!action.meta.aborted) {
        setError("Не удалось загрузить черновик.");
      }
    });
    return () => request.abort();
  }, [dispatch]);

  const handleCreate = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);
    const form = new FormData(event.currentTarget);
    const criterionName = String(form.get("criterion_name")).trim();
    const image = form.get("image");
    const video = form.get("video");
    if (!criterionName || !(image instanceof File) || !image.size || !(video instanceof File) || !video.size) {
      setError("Укажите название и выберите изображение и видео.");
      return;
    }

    try {
      setDraft(await dispatch(createCriterionDraft({ criterion_name: criterionName, image, video })).unwrap());
    } catch {
      setError("Не удалось сохранить черновик.");
    }
  };

  const handlePublish = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;

    setError(undefined);
    const form = new FormData(event.currentTarget);
    const description = String(form.get("short_description")).trim();
    const descriptionEN = String(form.get("description_en")).trim();
    const group = String(form.get("criterion_group")).trim();
    const points = Number(form.get("wells_points"));
    if (!description || !group) {
      setError("Укажите описание и группу критерия.");
      return;
    }
    if (!/^[A-Za-z0-9 ,.;:()'!?/-]{50,100}$/.test(descriptionEN) || !/[A-Za-z]/.test(descriptionEN)) {
      setError("Укажите описание на английском языке длиной от 50 до 100 символов.");
      return;
    }

    try {
      await dispatch(publishCriterion({
        id: draft.criterion_id,
        details: {
          short_description: description,
          description_en: descriptionEN,
          criterion_group: group,
          wells_points: points,
        },
      })).unwrap();
      void dispatch(loadCriteria());
      navigate(ROUTES.TILES);
    } catch {
      setError("Не удалось опубликовать критерий.");
    }
  };

  return (
    <section className="criterionForm glassSurface">
      <h1 className="tilesTitle mb-3">Добавление критерия</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      {loaded && (draft ? (
        <Form key={draft.criterion_id} onSubmit={handlePublish}>
          <p>{draft.criterion_name}</p>
          <Form.Group className="mb-3" controlId="criterionDescription">
            <Form.Label>Описание</Form.Label>
            <Form.Control as="textarea" name="short_description" defaultValue={draft.short_description} maxLength={500} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="criterionGroup">
            <Form.Label>Группа</Form.Label>
            <Form.Control name="criterion_group" defaultValue={draft.criterion_group} maxLength={50} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="criterionDescriptionEN">
            <Form.Label>Описание на английском</Form.Label>
            <Form.Control as="textarea" name="description_en" defaultValue={draft.description_en} minLength={50} maxLength={100} required />
            <Form.Text>От 50 до 100 символов</Form.Text>
          </Form.Group>
          <Form.Group className="mb-3" controlId="criterionPoints">
            <Form.Label>Вес в баллах</Form.Label>
            <Form.Control
              type="number"
              name="wells_points"
              defaultValue={draft.wells_points}
              min={MIN_WELLS_POINTS}
              max={MAX_WELLS_POINTS}
              step={0.1}
              required
            />
          </Form.Group>
          <Button type="submit">Опубликовать</Button>
        </Form>
      ) : (
        <Form onSubmit={handleCreate}>
          <Form.Group className="mb-3" controlId="criterionName">
            <Form.Label>Название</Form.Label>
            <Form.Control name="criterion_name" maxLength={150} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="criterionImage">
            <Form.Label>Изображение</Form.Label>
            <Form.Control type="file" name="image" accept="image/jpeg,image/png,image/gif,image/webp" required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="criterionVideo">
            <Form.Label>Видео</Form.Label>
            <Form.Control type="file" name="video" accept="video/mp4,video/quicktime,video/webm" required />
          </Form.Group>
          <Button type="submit">Далее</Button>
        </Form>
      ))}
    </section>
  );
}
