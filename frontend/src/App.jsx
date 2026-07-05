// import React from "react";
// import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
// import Dashboard from "./pages/Dashboard";
// import ChatInterface from "./components/Chat/ChatInterface";
// import "./styles/design-system.css";

// function App() {
//   return (
//     <Router>
//       <div className="app-container">
//         <aside
//           className="glass-panel"
//           style={{
//             width: "250px",
//             margin: "1rem",
//             padding: "1rem",
//             display: "flex",
//             flexDirection: "column",
//             gap: "1rem",
//           }}
//         >
//           <h2 style={{ color: "white", marginBottom: "2rem" }}>
//             FinAdvisor AI
//           </h2>
//           <nav
//             style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
//           >
//             <Link
//               to="/"
//               className="btn"
//               style={{
//                 background: "rgba(255,255,255,0.2)",
//                 color: "white",
//                 textAlign: "left",
//                 justifyContent: "flex-start",
//               }}
//             >
//               Dashboard
//             </Link>
//             <Link
//               to="/chat"
//               className="btn btn-primary"
//               style={{ textAlign: "left", justifyContent: "flex-start" }}
//             >
//               Chat with AI
//             </Link>
//           </nav>
//         </aside>

//         <main style={{ flex: 1, padding: "1rem", overflowY: "auto" }}>
//           <Routes>
//             {/* <Route path="/" element={<Dashboard />} /> */}
//             {/* <Route path="/chat" element={<ChatInterface />} /> */}
//             <Route path="/" element={<Navigate to="/login" replace />} />
//             <Route path="/login" element={<Login />} />
//             <Route
//               path="/dashboard"
//               element={<ProtectedRoute component={Dashboard} />}
//             />
//             <Route path="/chat" element={<ProtectedRoute component={Chat} />} />
//             <Route path="/callback" element={<Callback />} />
//           </Routes>
//         </main>
//       </div>
//     </Router>
//   );
// }

// export default App;

import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Chat from "./components/Chat/ChatInterface";
import ProtectedRoute from "./components/ProtectedRoute";
import Callback from "./pages/Callback"; // new import
import { useLocation } from "react-router-dom";
import "./styles/design-system.css";

export default function App() {
  const location = useLocation();
  console.log("[App] route rendered:", location.pathname + location.search);
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={<ProtectedRoute component={Dashboard} />}
      />
      <Route path="/chat" element={<ProtectedRoute component={Chat} />} />
      <Route path="/callback" element={<Callback />} />
    </Routes>
  );
}
