import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import Auth0ProviderWithNavigate from "./auth/auth0-provider-with-navigate";
import AxiosInterceptor from "./components/AxiosInterceptor";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <AxiosInterceptor>
          <App />
        </AxiosInterceptor>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
  </React.StrictMode>,
);
