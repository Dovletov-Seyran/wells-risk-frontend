import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getCriterionCatalog, type CatalogCriterion } from "./nativeApi";

export const MINIMUM_SIMILARITY = 0.05;
export const TOP_K = 3;

interface CatalogState {
  criteria: CatalogCriterion[];
  vectors: Record<string, number[]>;
  matches: number[] | null;
  loading: boolean;
  searching: boolean;
  catalogError: boolean;
  searchError: boolean;
}

const initialState: CatalogState = {
  criteria: [],
  vectors: {},
  matches: null,
  loading: false,
  searching: false,
  catalogError: false,
  searchError: false,
};

const catalogThunk = createAsyncThunk.withTypes<{ state: { catalog: CatalogState } }>();

export const loadCatalog = catalogThunk("catalog/load", getCriterionCatalog, {
  condition: (_, { getState }) => !getState().catalog.loading,
});

export const searchCatalog = catalogThunk("catalog/search", async (file: File, { getState }) => {
  const { criteria, vectors } = getState().catalog;
  const descriptions = [...new Set(criteria.map((criterion) => criterion.description_en))];
  const missing = descriptions.filter((description) => !vectors[description]);
  const { textVectors, imageVector } = await import("./siglip");
  const newVectors = missing.length ? await textVectors(missing) : {};
  const image = await imageVector(file);

  const matches = criteria.map((criterion) => {
    const text = newVectors[criterion.description_en] ?? vectors[criterion.description_en];
    const similarity = text.reduce((score, value, index) => score + value * image[index], 0);
    return { id: criterion.criterion_id, similarity };
  })
    .filter(({ similarity }) => similarity >= MINIMUM_SIMILARITY)
    .sort((left, right) => right.similarity - left.similarity || left.id - right.id)
    .map(({ id }) => id);
  return { matches, newVectors };
}, {
  condition: (_, { getState }) => {
    const { loading, searching, criteria } = getState().catalog;
    return !loading && !searching && criteria.length > 0;
  },
});

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {
    clearSearch(state) {
      state.matches = null;
      state.searchError = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadCatalog.pending, (state) => {
        state.loading = true;
        state.catalogError = false;
      })
      .addCase(loadCatalog.fulfilled, (state, { payload }) => {
        const descriptions = new Set(payload.map((criterion) => criterion.description_en));
        state.criteria = payload;
        state.vectors = Object.fromEntries(
          Object.entries(state.vectors).filter(([description]) => descriptions.has(description)),
        );
        state.matches = null;
        state.searchError = false;
        state.loading = false;
      })
      .addCase(loadCatalog.rejected, (state) => {
        state.catalogError = true;
        state.loading = false;
      })
      .addCase(searchCatalog.pending, (state) => {
        state.searching = true;
        state.searchError = false;
      })
      .addCase(searchCatalog.fulfilled, (state, { payload }) => {
        Object.assign(state.vectors, payload.newVectors);
        state.matches = payload.matches;
        state.searching = false;
      })
      .addCase(searchCatalog.rejected, (state) => {
        state.searchError = true;
        state.searching = false;
      });
  },
});

export const { clearSearch } = catalogSlice.actions;
export default catalogSlice.reducer;
