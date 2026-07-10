import { apiClient } from "./client";

// The backend returns 403 with a human-readable `detail` when the caller's Auth0
// permissions don't include what a route requires (e.g. missing visit:access, or
// carrying the no-chat:access restriction). Callers use this to distinguish a
// permission denial from any other failure and surface the backend's own message.
export function getAccessDeniedMessage(error) {
  if (error?.response?.status === 403) {
    return error.response.data?.detail || "You don't have access for this feature.";
  }
  return null;
}

export async function getDashboardSummary() {
  const { data } = await apiClient.get("/finance/dashboard");
  return data;
}

export async function getFinanceInsights(months = 6) {
  const { data } = await apiClient.get("/finance/insights", { params: { months } });
  return data;
}

export async function getBudgetRecommendations() {
  const { data } = await apiClient.get("/finance/budget-recommendations");
  return data;
}

export async function getExpenses() {
  const { data } = await apiClient.get("/finance/expenses");
  return data;
}

export async function getInvestments() {
  const { data } = await apiClient.get("/finance/investments");
  return data;
}

export async function getSavingsGoals() {
  const { data } = await apiClient.get("/finance/savings");
  return data;
}

export async function addExpense(payload) {
  const { data } = await apiClient.post("/finance/expenses", payload);
  return data;
}

export async function previewExpenseImport(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.post("/finance/expenses/import/preview", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function confirmExpenseImport(rows) {
  const { data } = await apiClient.post("/finance/expenses/import/confirm", { rows });
  return data;
}

export async function addInvestment(payload) {
  const { data } = await apiClient.post("/finance/investments", payload);
  return data;
}

export async function addSavingsGoal(payload) {
  const { data } = await apiClient.post("/finance/savings", payload);
  return data;
}

export async function contributeSavingsGoal(goalId, amount) {
  const { data } = await apiClient.post(`/finance/savings/${goalId}/contribute`, { amount });
  return data;
}

export async function getProfile() {
  const { data } = await apiClient.get("/finance/profile");
  return data;
}

export async function updateProfileLocation(countryCode) {
  const { data } = await apiClient.post("/finance/profile/location", { country_code: countryCode });
  return data;
}

export async function sendChatMessage(message) {
  const { data } = await apiClient.post("/chat/", { message });
  return data.response;
}

export async function getChatGreeting() {
  const { data } = await apiClient.post("/chat/greeting");
  return data.response;
}
