/**
 * Simple custom selector hook.
 * We use a wrapper so that if we ever add middleware or change the store setup,
 * components only need to import this hook instead of "react-redux" directly.
 */
import { useSelector } from "react-redux";

export const useAppSelector = (selector) => useSelector(selector);
