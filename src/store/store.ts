import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import criteriaReducer from "./criteriaSlice";
import physicianReducer from "./physicianSlice";

export const store = configureStore({
  reducer: { criteria: criteriaReducer, physician: physicianReducer },
});

type RootState = ReturnType<typeof store.getState>;
type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const useApiLoading = () =>
  useAppSelector((state) => state.physician.loading || state.criteria.pending > 0);
