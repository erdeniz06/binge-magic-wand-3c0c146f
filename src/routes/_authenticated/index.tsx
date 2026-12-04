import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { HomeScreen } from "@/components/tiviya/HomeScreen";
import { SearchScreen } from "@/components/tiviya/SearchScreen";
import { ActivityScreen } from "@/components/tiviya/ActivityScreen";
import { ProfileScreen } from "@/components/tiviya/ProfileScreen";
import { BottomNav, type Tab } from "@/components/tiviya/BottomNav";
import { AiFab } from "@/components/tiviya/AiFab";
import { AiChatSheet } from "@/components/tiviya/AiChatSheet";
import { LogActivityDialog } from "@/components/tiviya/LogActivityDialog";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "TiViya — Track, discover and discuss TV series" },
      { name: "description", content: "TiViya is a TV series tracking, discovery and social platform with AI-powered recommendations." },
      { property: "og:title", content: "TiViya" },
      { property: "og:description", content: "Track, discover and discuss TV series with AI-powered recommendations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TiViyaApp,
});

function TiViyaApp() {
  const [tab, setTab] = useState<Tab>("home");
  const [ai, setAi] = useState(false);
  const [log, setLog] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground mx-auto max-w-md relative">
      {tab === "home" && <HomeScreen />}
      {tab === "search" && <SearchScreen />}
      {tab === "activity" && <ActivityScreen />}
      {tab === "profile" && <ProfileScreen />}

      <AiFab onClick={() => setAi(true)} />

      <BottomNav active={tab} onChange={setTab} onPlus={() => setLog(true)} />

      <AiChatSheet open={ai} onOpenChange={setAi} />
      <LogActivityDialog open={log} onOpenChange={setLog} />
    </div>
  );
}
