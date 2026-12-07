import { useState } from "react";
import { HomeScreen } from "@/components/tiviya/HomeScreen";
import { SearchScreen } from "@/components/tiviya/SearchScreen";
import { ActivityScreen } from "@/components/tiviya/ActivityScreen";
import { ProfileScreen } from "@/components/tiviya/ProfileScreen";
import { BottomNav, type Tab } from "@/components/tiviya/BottomNav";
import { AiFab } from "@/components/tiviya/AiFab";
import { AiChatSheet } from "@/components/tiviya/AiChatSheet";
import { WelcomeTour } from "@/components/tiviya/WelcomeTour";
import { LogActivityDialog } from "@/components/tiviya/LogActivityDialog";

export default function TiViyaApp() {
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
      <WelcomeTour />
    </div>
  );
}
