import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ChatPage } from "@/pages/chat-page";
import { TaskPage } from "@/pages/task-page";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/chat" replace />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/task/:taskId" element={<TaskPage />} />
      <Route path="*" element={<Navigate to="/chat" replace />} />
    </Routes>
  );
}
