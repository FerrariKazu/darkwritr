import { FlaskConical } from "lucide-react";

export default function ExperimentsSettings() {
  return (
    <div className="w-full flex flex-col items-center pt-3 gap-6">
      <div className="flex items-center gap-2">
        <FlaskConical size={20} />
        <h2 className="text-lg font-semibold">Experimental Features</h2>
      </div>
      <p className="text-muted-foreground text-sm">
        This section is reserved for upcoming experimental features.
      </p>
    </div>
  );
}