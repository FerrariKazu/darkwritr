import { Heart, Info } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function AboutSettings() {
  // const { t } = useTranslation("translation", { keyPrefix: "settings.about" });
  
  return (
    <div className="w-full flex flex-col items-center pt-3 gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="bg-primary/10 p-3 rounded-full">
          <Info className="text-primary" size={32} />
        </div>
        <h1 className="text-2xl font-bold">Darkwrite</h1>
        <p className="text-muted-foreground text-center max-w-md">
          A privacy-focused, offline-first notebook application
        </p>
      </div>
      
      <div className="w-full max-w-md bg-view-2 p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Special Thanks</h2>
        <div className="flex items-center gap-2 p-3 bg-background/50 rounded-md">
          <Heart className="text-red-500" size={18} />
          <span>Special thank you for the idea, Sandy Antonius!</span>
        </div>
      </div>
      
      <div className="w-full max-w-md bg-view-2 p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Open Source</h2>
        <p className="text-muted-foreground text-sm">
          Darkwrite is open source software licensed under the AGPL-3.0 license.
        </p>
      </div>
    </div>
  );
}