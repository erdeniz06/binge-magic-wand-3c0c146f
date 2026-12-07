import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEY = "tiviya-welcome-seen";

const STEPS = [
  { icon: "📺", title: "Find where to watch", text: "Every series page shows which streaming services carry it in your country." },
  { icon: "📔", title: "Your TV diary", text: "Log the years you watched each show. Five years from now you'll still know when you binged it — and how it compares to today." },
  { icon: "⭐", title: "Rate actors too", text: "Rate each actor's performance out of 10. Your top-rated actors become your Favorite Actors automatically." },
  { icon: "💬", title: "Reviews & activity", text: "Read real reviews, write your own and follow what's happening in the Activity tab." },
  { icon: "📋", title: "Build your lists", text: "Keep Watching, Watched and Watchlist shelves, rank your favorites and explore lists like the NYT 100." },
];

export function WelcomeTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!localStorage.getItem(KEY)) setOpen(true);
  }, []);
  const close = () => {
    localStorage.setItem(KEY, "1");
    setOpen(false);
  };
  const s = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm text-center">
        <div className="text-5xl mt-2" aria-hidden="true">{s.icon}</div>
        <DialogTitle className="text-xl">{s.title}</DialogTitle>
        <DialogDescription className="text-sm">{s.text}</DialogDescription>
        <div className="flex justify-center gap-1.5 my-2">
          {STEPS.map((_, n) => (
            <span key={n} className={cn("h-1.5 rounded-full transition-all", n === i ? "w-5 bg-primary" : "w-1.5 bg-muted")} />
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={close}>Skip</Button>
          <Button className="flex-1" onClick={() => (last ? close() : setI(i + 1))}>
            {last ? "Start watching" : "Next"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
