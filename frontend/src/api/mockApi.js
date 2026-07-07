// ---------------------------------------------------------------------------
// Mock API layer.
//
// Every function here mirrors an endpoint the real FastAPI + LangChain
// backend will eventually expose. Swap the body of each function for a
// `fetch('/api/...')` call once the backend is live — the call signatures
// are designed to match the expected contract so components don't change.
// ---------------------------------------------------------------------------

const CATEGORY_KEYWORDS = {
  Food: [
    "restaurant",
    "cafe",
    "coffee",
    "grocery",
    "grocer",
    "swiggy",
    "zomato",
    "dinner",
    "lunch",
  ],
  Rent: ["rent", "landlord", "lease"],
  Utilities: [
    "electric",
    "water bill",
    "internet",
    "wifi",
    "gas bill",
    "utility",
  ],
  Transport: ["uber", "ola", "taxi", "fuel", "petrol", "metro", "bus fare"],
  Shopping: ["amazon", "flipkart", "mall", "clothes", "shoes"],
  Entertainment: ["netflix", "spotify", "movie", "concert", "game"],
  Health: ["pharmacy", "doctor", "hospital", "medicine", "gym"],
};

function ruleBasedCategory(merchantOrNote = "") {
  const s = merchantOrNote.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((k) => s.includes(k))) return category;
  }
  return null; // falls back to "Other" or an LLM call in the real backend
}

let _transactions = [
  {
    id: "t1",
    date: "2026-07-01",
    amount: 1200,
    currency: "INR",
    category: "Food",
    merchant: "Swiggy",
  },
  {
    id: "t2",
    date: "2026-07-02",
    amount: 18000,
    currency: "INR",
    category: "Rent",
    merchant: "Landlord",
  },
  {
    id: "t3",
    date: "2026-07-03",
    amount: 799,
    currency: "INR",
    category: "Entertainment",
    merchant: "Netflix",
  },
  {
    id: "t4",
    date: "2026-07-04",
    amount: 2400,
    currency: "INR",
    category: "Shopping",
    merchant: "Amazon",
  },
  {
    id: "t5",
    date: "2026-07-05",
    amount: 45,
    currency: "USD",
    category: "Food",
    merchant: "Blue Bottle Coffee",
  },
];

let _goals = [
  {
    id: "g1",
    name: "Emergency fund",
    target: 100000,
    saved: 32000,
    targetDate: "2026-12-31",
  },
  {
    id: "g2",
    name: "Japan trip",
    target: 250000,
    saved: 60000,
    targetDate: "2027-03-01",
  },
];

export async function getTransactions() {
  await delay(150);
  return [..._transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function addTransaction({
  amount,
  currency,
  merchant,
  note,
  date,
}) {
  await delay(200);
  const category = ruleBasedCategory(merchant || note) || "Other";
  const tx = {
    id: `t${Date.now()}`,
    date: date || new Date().toISOString().slice(0, 10),
    amount: Number(amount),
    currency: currency || "INR",
    category,
    merchant: merchant || note || "Uncategorized",
  };
  _transactions = [tx, ..._transactions];
  return tx;
}

export async function getInsights() {
  await delay(150);
  const byCategory = {};
  for (const tx of _transactions) {
    const inInr = tx.currency === "INR" ? tx.amount : tx.amount * 83; // rough fallback
    byCategory[tx.category] = (byCategory[tx.category] || 0) + inInr;
  }
  const total = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const alerts = [];
  if (byCategory.Food && byCategory.Food > total * 0.3) {
    alerts.push("Food spending is over 30% of tracked spend this period.");
  }
  return {
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({
      category,
      amount,
    })),
    total,
    alerts,
  };
}

export async function getGoals() {
  await delay(120);
  return _goals;
}

export async function addGoal({ name, target, targetDate }) {
  await delay(150);
  const goal = {
    id: `g${Date.now()}`,
    name,
    target: Number(target),
    saved: 0,
    targetDate,
  };
  _goals = [..._goals, goal];
  return goal;
}

// Real, keyless currency conversion — same API named in the project brief.
export async function convertCurrency(amount, from, to) {
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${from}`);
    const data = await res.json();
    const rate = data?.rates?.[to];
    if (!rate) throw new Error("rate not found");
    return { amount: amount * rate, rate, from, to };
  } catch (e) {
    return {
      amount: null,
      rate: null,
      from,
      to,
      error: "Conversion unavailable",
    };
  }
}

// Simulated agent reply. Replace with a POST to the LangChain agent endpoint.
export async function sendChatMessage(message, history) {
  await delay(400);
  const lower = message.toLowerCase();

  if (lower.includes("goal") || lower.includes("sav")) {
    return "Tell me the goal name, target amount, and target date — I'll set it up and estimate a monthly savings rate to hit it.";
  }
  if (
    lower.includes("spend") ||
    lower.includes("breakdown") ||
    lower.includes("insight")
  ) {
    const insights = await getInsights();
    const top = [...insights.byCategory].sort((a, b) => b.amount - a.amount)[0];
    return top
      ? `Your largest tracked category is ${top.category} at ₹${Math.round(top.amount).toLocaleString("en-IN")}. Check the Insights tab for the full breakdown.`
      : "I don't have enough transactions yet to break down spending. Log a few in the Transactions tab and I'll analyze them.";
  }
  if (
    lower.match(/\d+/) &&
    (lower.includes("spent") ||
      lower.includes("paid") ||
      lower.includes("bought"))
  ) {
    return "Got it — I'll log that. You can also use the Transactions tab for a structured entry with currency and category.";
  }
  return "I can help categorize spending, break down where your money goes, or set up a savings goal. What would you like to do?";
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
