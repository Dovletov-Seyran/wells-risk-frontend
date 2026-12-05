import axios from "axios";

const physiciansApi = axios.create({ baseURL: "/api/physicians", timeout: 10_000 });
const accessTokenKey = "wells_access_token";

export const physicianHeaders = (token: string | null) =>
  token ? { Authorization: `Bearer ${token}` } : undefined;

export async function loginPhysician(login: string, password: string) {
  const { data } = await physiciansApi.post<{ access_token: string }>("/login", {
    login,
    password,
  });
  if (!data.access_token) throw new Error("Сервер не вернул токен");
  localStorage.setItem(accessTokenKey, data.access_token);
  return data.access_token;
}

export async function logoutPhysician(token: string) {
  try {
    await physiciansApi.post("/logout", undefined, { headers: physicianHeaders(token) });
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 403) throw error;
  }
  localStorage.removeItem(accessTokenKey);
}
