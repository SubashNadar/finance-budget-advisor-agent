import { apiClient } from "./client";

export async function getDashboardSummary() {
  const { data } = await apiClient.get("/finance/dashboard");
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

export async function addInvestment(payload) {
  const { data } = await apiClient.post("/finance/investments", payload);
  return data;
}

export async function addSavingsGoal(payload) {
  const { data } = await apiClient.post("/finance/savings", payload);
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
