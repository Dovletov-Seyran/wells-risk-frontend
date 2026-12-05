import { Api } from "./Api";

export const criteriaApi = new Api({ baseURL: "/", timeout: 10_000 }).criteria;
