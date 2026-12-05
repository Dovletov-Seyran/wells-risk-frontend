import {
  createAsyncThunk,
  createSlice,
  isAnyOf,
  isFulfilled,
  isPending,
  isRejected,
  type PayloadAction,
} from "@reduxjs/toolkit";
import axios from "axios";
import { criteriaApi } from "../api/criteriaApi";
import { physicianHeaders } from "../api/physiciansApi";
import { MIN_WELLS_POINTS, type WellsCriterion } from "../modules/criteria";
import { CRITERIA_MOCK } from "../modules/mock";
import { physicianLoggedOut, type PhysicianState } from "./physicianSlice";

const CRITERIA_PER_PAGE = 10;

interface CriteriaPage {
  data: WellsCriterion[];
  total: number;
  page: number;
}

interface CriterionFeedQuery {
  criterionId?: number;
  next?: boolean;
}

interface CriterionFeedResult {
  criterion: WellsCriterion | null;
  feedSessionId?: string;
  feedBatch?: number;
}

interface CriteriaState {
  minPoints: number;
  appliedMinPoints: number;
  currentPage: number;
  totalPages: number;
  criteria: WellsCriterion[];
  criterion: WellsCriterion | null;
  feedSessionId: string | undefined;
  feedBatch: number | undefined;
  listRequestId: string | null;
  feedRequestId: string | null;
  listError: boolean;
  feedError: boolean;
  pending: number;
}

const initialState: CriteriaState = {
  minPoints: MIN_WELLS_POINTS,
  appliedMinPoints: MIN_WELLS_POINTS,
  currentPage: 1,
  totalPages: 0,
  criteria: [],
  criterion: null,
  feedSessionId: undefined,
  feedBatch: undefined,
  listRequestId: null,
  feedRequestId: null,
  listError: false,
  feedError: false,
  pending: 0,
};

const criterionThunk = createAsyncThunk.withTypes<{
  state: { criteria: CriteriaState; physician: PhysicianState };
}>();

function isBackendUnavailable(error: unknown) {
  return axios.isAxiosError(error) &&
    !axios.isCancel(error) &&
    (!error.response || error.response.status >= 500);
}

export const loadCriteria = criterionThunk(
  "criteria/loadCriteria",
  async (_, { getState, signal }): Promise<CriteriaPage> => {
    const { criteria, physician } = getState();
    const minPoints = criteria.appliedMinPoints;
    const headers = physicianHeaders(physician.token);
    const maxPage = (total: number) => Math.max(1, Math.ceil(total / CRITERIA_PER_PAGE));
    const mockPage = () => {
      const matches = CRITERIA_MOCK.filter((criterion) => criterion.wells_points >= minPoints);
      const page = Math.min(criteria.currentPage, maxPage(matches.length));
      const offset = (page - 1) * CRITERIA_PER_PAGE;
      return { data: matches.slice(offset, offset + CRITERIA_PER_PAGE), total: matches.length, page };
    };
    if (import.meta.env.MODE === "pages") return mockPage();

    const fetchPage = async (page: number) => {
      const response = await criteriaApi.listCriteria(
        { min_points: minPoints, page, limit: CRITERIA_PER_PAGE },
        { headers, signal },
      );
      return response.data as CriteriaPage;
    };

    try {
      const result = await fetchPage(criteria.currentPage);
      const lastPage = maxPage(result.total);
      return result.page > lastPage ? await fetchPage(lastPage) : result;
    } catch (error) {
      if (physician.token || !isBackendUnavailable(error)) throw error;
      return mockPage();
    }
  },
);

export const loadCriterionFeed = criterionThunk(
  "criteria/loadCriterionFeed",
  async (query: CriterionFeedQuery | undefined, { getState, signal }): Promise<CriterionFeedResult> => {
    const { criteria, physician } = getState();
    const headers = physicianHeaders(physician.token);
    const criterionId = query?.criterionId;
    const mockFeed = (): CriterionFeedResult => {
      const matches = CRITERIA_MOCK.filter((criterion) => criterion.wells_points >= criteria.appliedMinPoints);
      if (query?.next) {
        const index = matches.findIndex((criterion) => criterion.criterion_id === criterionId);
        return { criterion: (matches[index + 1] ?? matches[0]) ?? null };
      }
      if (criterionId === undefined) return { criterion: matches[0] ?? null };
      return { criterion: CRITERIA_MOCK.find((criterion) => criterion.criterion_id === criterionId) ?? null };
    };
    if (import.meta.env.MODE === "pages") return mockFeed();

    try {
      const response = await criteriaApi.getCriterionFeed({
        criterion_id: criterionId,
        next: query?.next,
        feed_session_id: criteria.feedSessionId,
        feed_batch: criteria.feedBatch,
      }, { headers, signal });
      const criterion = response.data as WellsCriterion & { feed_session_id: string; feed_batch: number };
      return { criterion, feedSessionId: criterion.feed_session_id, feedBatch: criterion.feed_batch };
    } catch (error) {
      if (!physician.token && isBackendUnavailable(error)) {
        return mockFeed();
      }
      if (axios.isAxiosError(error) && error.response?.status === 404) return { criterion: null };
      throw error;
    }
  },
);

export const loadCriterionDraft = criterionThunk(
  "criteria/loadCriterionDraft",
  async (_, { getState, signal }) => {
    const headers = physicianHeaders(getState().physician.token);
    try {
      const response = await criteriaApi.getCriterionDraft({ headers, signal });
      return response.data as WellsCriterion;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return null;
      throw error;
    }
  },
);

export const createCriterionDraft = criterionThunk(
  "criteria/createCriterionDraft",
  async (draft: { criterion_name: string; image: File; video: File }, { getState, signal }) => {
    const headers = physicianHeaders(getState().physician.token);
    const response = await criteriaApi.createCriterion(draft, { headers, signal });
    return response.data as WellsCriterion;
  },
);

interface CriterionPublication {
  short_description: string;
  criterion_group: string;
  wells_points: number;
}

export const publishCriterion = criterionThunk(
  "criteria/publishCriterion",
  async ({ id, details }: { id: number; details: CriterionPublication }, { getState, signal }) => {
    const headers = physicianHeaders(getState().physician.token);
    await criteriaApi.publishCriterion(id, details, { headers, signal });
  },
);

export const deleteCriterion = criterionThunk(
  "criteria/deleteCriterion",
  async (id: number, { getState, signal }) => {
    const headers = physicianHeaders(getState().physician.token);
    await criteriaApi.deleteCriterion(id, { headers, signal });
    return id;
  },
);

export const setCriterionLike = criterionThunk(
  "criteria/setCriterionLike",
  async ({ id, value }: { id: number; value: 0 | 1 }, { getState, signal }) => {
    const headers = physicianHeaders(getState().physician.token);
    const response = await criteriaApi.setCriterionLike(id, { value }, { headers, signal });
    return response.data as WellsCriterion;
  },
);

const criterionRequests = [
  loadCriteria,
  loadCriterionFeed,
  loadCriterionDraft,
  createCriterionDraft,
  publishCriterion,
  deleteCriterion,
  setCriterionLike,
] as const;

const criteriaSlice = createSlice({
  name: "criteria",
  initialState,
  reducers: {
    setMinPoints(state, { payload }: PayloadAction<number>) {
      state.minPoints = payload;
    },
    applyMinPoints(state) {
      state.appliedMinPoints = state.minPoints;
      state.currentPage = 1;
    },
    setCurrentPage(state, { payload }: PayloadAction<number>) {
      state.currentPage = payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(physicianLoggedOut, (state) => ({
        ...initialState,
        pending: state.pending,
        feedSessionId: state.feedSessionId,
        feedBatch: state.feedBatch,
      }))
      .addCase(loadCriteria.pending, (state, { meta }) => {
        state.listRequestId = meta.requestId;
        state.listError = false;
      })
      .addCase(loadCriteria.fulfilled, (state, { payload, meta }) => {
        if (state.listRequestId !== meta.requestId) return;
        state.criteria = payload.data;
        state.currentPage = payload.page;
        state.totalPages = Math.ceil(payload.total / CRITERIA_PER_PAGE);
        state.listRequestId = null;
      })
      .addCase(loadCriteria.rejected, (state, { meta }) => {
        if (state.listRequestId !== meta.requestId) return;
        state.listError = !meta.aborted;
        state.listRequestId = null;
      })
      .addCase(loadCriterionFeed.pending, (state, { meta }) => {
        state.feedRequestId = meta.requestId;
        state.criterion = null;
        state.feedError = false;
      })
      .addCase(loadCriterionFeed.fulfilled, (state, { payload, meta }) => {
        if (state.feedRequestId !== meta.requestId) return;
        state.criterion = payload.criterion;
        state.feedSessionId = payload.feedSessionId;
        state.feedBatch = payload.feedBatch;
        state.feedRequestId = null;
      })
      .addCase(loadCriterionFeed.rejected, (state, { meta }) => {
        if (state.feedRequestId !== meta.requestId) return;
        state.feedError = !meta.aborted;
        state.feedRequestId = null;
      })
      .addCase(deleteCriterion.fulfilled, (state, { payload }) => {
        state.criteria = state.criteria.filter((criterion) => criterion.criterion_id !== payload);
        if (state.criterion?.criterion_id === payload) state.criterion = null;
      })
      .addCase(setCriterionLike.fulfilled, (state, { payload }) => {
        if (state.criterion?.criterion_id === payload.criterion_id) state.criterion = payload;
        const criterion = state.criteria.find((entry) => entry.criterion_id === payload.criterion_id);
        if (criterion) {
          criterion.like_count = payload.like_count;
          criterion.is_liked = payload.is_liked;
        }
      })
      .addMatcher(isPending(...criterionRequests), (state) => {
        state.pending += 1;
      })
      .addMatcher(isAnyOf(isFulfilled(...criterionRequests), isRejected(...criterionRequests)), (state) => {
        state.pending -= 1;
      });
  },
});

export const { setMinPoints, applyMinPoints, setCurrentPage } = criteriaSlice.actions;
export default criteriaSlice.reducer;
