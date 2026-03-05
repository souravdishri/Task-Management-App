/**
 * Login mutation: calls loginApi, then stores token + user and redirects.
 * Server validation errors (fieldErrors) can be passed to form's setError.
 */
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { loginApi } from "../api/authApi.js";
import { setAccessToken } from "../../../shared/lib/authTokenStore.js";
import { setUser, setStatus } from "../store/authSlice.js";

export function useLoginMutation() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: loginApi,
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      dispatch(setUser(data.user));
      dispatch(setStatus("authenticated"));
      navigate("/app/tasks", { replace: true });
    },
  });
}
