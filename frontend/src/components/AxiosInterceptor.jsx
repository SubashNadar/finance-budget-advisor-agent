import { useAuth0 } from "@auth0/auth0-react";
import { useEffect } from "react";
import { apiClient } from "../api/client";

export default function AxiosInterceptor({ children }) {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  useEffect(() => {
    const interceptor = apiClient.interceptors.request.use(
      async (config) => {
        if (isAuthenticated) {
          try {
            const token = await getAccessTokenSilently();
            config.headers.Authorization = `Bearer ${token}`;
          } catch (error) {
            console.error("Failed to get access token", error);
          }
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    return () => {
      apiClient.interceptors.request.eject(interceptor);
    };
  }, [getAccessTokenSilently, isAuthenticated]);

  return children;
}
