/**
 * Simple custom dispatch hook.
 * We use a wrapper so that if we ever add middleware or change the store setup,
 * components only need to import this hook instead of \"react-redux\" directly.
 */
import { useDispatch } from "react-redux";

export const useAppDispatch = () => useDispatch();
