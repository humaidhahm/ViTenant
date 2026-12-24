"use client";

import dynamic from "next/dynamic";
import React from "react";
import { usePathname } from "next/navigation";
import { CgpaPromptModal } from "@/components/CgpaPromptModal";
import { CounsellingRankPromptModal } from "@/components/CounsellingRankPromptModal";

const ClickSpark = dynamic(() => import("@/components/ClickSpark"), { ssr: false });
export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const enableClickSpark = pathname === "/";

  return (
    <>
      {enableClickSpark ? (
        <ClickSpark sparkColor="#3b82f6" sparkSize={12} sparkRadius={22} sparkCount={8} duration={450}>
          {children}
        </ClickSpark>
      ) : (
        children
      )}
      <CgpaPromptModal />
      {/* Locked until 2027 hostel counselling ranks come out — flip to true to
          make the rank prompt compulsory again. */}
      <CounsellingRankPromptModal enabled={false} />
    </>
  );
}
