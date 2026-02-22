"use client";

import dynamic from "next/dynamic";
import React from "react";

const ClickSpark = dynamic(() => import("@/components/ClickSpark"), {
  ssr: false,
});
const GlobalChatPopup = dynamic(
  () => import("@/components/GlobalChatPopup").then((m) => m.GlobalChatPopup),
  { ssr: false }
);

export function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <ClickSpark sparkColor="#3b82f6" sparkSize={12} sparkRadius={22} sparkCount={8} duration={450}>
      {children}
      <GlobalChatPopup />
    </ClickSpark>
  );
}
