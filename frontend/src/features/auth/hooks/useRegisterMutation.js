/**
 * Register mutation: calls registerApi, then stores token + user and redirects.
 * Server validation errors (fieldErrors) can be passed to form's setError.
 */
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { registerApi } from "../api/authApi.js";
import { setAccessToken } from "../../../shared/lib/authTokenStore.js";
import { setUser, setStatus } from "../store/authSlice.js";

export function useRegisterMutation() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: registerApi,
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      dispatch(setUser(data.user));
      dispatch(setStatus("authenticated"));
      navigate("/app/tasks", { replace: true });
    },
  });
}
