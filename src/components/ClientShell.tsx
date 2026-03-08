"use client";

import dynamic from "next/dynamic";
import React from "react";
import { usePathname } from "next/navigation";
import { CgpaPromptModal } from "@/components/CgpaPromptModal";
import { CounsellingRankPromptModal } from "@/components/CounsellingRankPromptModal";
import { AdminNotificationsPanel } from "@/components/AdminNotificationsPanel";
import { CounsellingThankYouModal } from "@/components/CounsellingThankYouModal";

const ClickSpark = dynamic(() => import("@/components/ClickSpark"), { ssr: false });
export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const enableClickSpark = pathname === "/";
  const isLandingPage = pathname === "/";

  return (
    <>
      {enableClickSpark ? (
        <ClickSpark sparkColor="#3b82f6" sparkSize={12} sparkRadius={22} sparkCount={8} duration={450}>
          <div className={!isLandingPage ? "sm:pr-64" : ""}>{children}</div>
        </ClickSpark>
      ) : (
        <div className={!isLandingPage ? "sm:pr-64" : ""}>{children}</div>
      )}
      <CgpaPromptModal />
      <CounsellingRankPromptModal />
      <CounsellingThankYouModal enabled={isLandingPage} />
      {!isLandingPage && <AdminNotificationsPanel />}
    </>
  );
}
