import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logoutApi } from "../api/authApi.js";
import { clearAccessToken } from "../../../shared/lib/authTokenStore.js";
import { logout } from "../store/authSlice.js";
import { broadcastLogout } from "../../../shared/utils/storageEvents.js";

export function useLogoutMutation() {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logoutApi,
    onSettled: () => {
      // Whether the server logout succeeds or not, we must clear client state.
      clearAccessToken();
      dispatch(logout());
      qc.clear();
      broadcastLogout();
      navigate("/auth/login", { replace: true });
    },
  });
}

