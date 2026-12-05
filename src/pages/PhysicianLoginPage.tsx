import axios from "axios";
import { type SubmitEvent } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { Navigate, useNavigate } from "react-router-dom";
import { loginPhysician } from "../api/physiciansApi";
import { ROUTES } from "../Routes";
import {
  physicianLoggedIn,
  physicianRequestFailed,
  physicianRequestStarted,
} from "../store/physicianSlice";
import { useAppDispatch, useAppSelector } from "../store/store";

export const PhysicianLoginPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { token, error } = useAppSelector((state) => state.physician);

  if (token) return <Navigate to={ROUTES.TILES} replace />;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const login = String(form.get("login")).trim();
    const password = String(form.get("password"));
    if (!login) {
      dispatch(physicianRequestFailed("Укажите логин."));
      return;
    }

    dispatch(physicianRequestStarted());
    try {
      const token = await loginPhysician(login, password);
      dispatch(physicianLoggedIn(token));
      navigate(ROUTES.TILES);
    } catch (error) {
      const invalid = axios.isAxiosError(error) && error.response?.status === 403;
      dispatch(physicianRequestFailed(invalid ? "Неверный логин или пароль." : "Не удалось войти."));
    }
  };

  return (
    <section className="criterionForm glassSurface">
      <h1 className="tilesTitle mb-3">Вход</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="physicianLogin">
          <Form.Label>Логин</Form.Label>
          <Form.Control name="login" autoComplete="username" required />
        </Form.Group>
        <Form.Group className="mb-3" controlId="physicianPassword">
          <Form.Label>Пароль</Form.Label>
          <Form.Control name="password" type="password" autoComplete="current-password" required />
        </Form.Group>
        <Button type="submit">Войти</Button>
      </Form>
    </section>
  );
};
