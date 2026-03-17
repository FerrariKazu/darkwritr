import {
  Button,
  ControlledDialogProps,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
} from "@/components/ui";
import { ReactNode, useEffect, useRef, useState } from "react";
import useCreateWorkspace from "./use-create-workspace";
import { getDefaultWorkspaceConfiguration } from "@/lib/workspace-config";
import { useWorkspaceManager } from "@/hooks/use-workspace-manager";
import { toast } from "@/components/ui";

export default function NewWorkspaceDialog(
  props: ControlledDialogProps & { children: ReactNode },
) {
  const [name, setName] = useState("");
  const nameRef = useRef<HTMLInputElement | null>(null);
  const createMutation = useCreateWorkspace();
  const manager = useWorkspaceManager();

  useEffect(() => {
    if (props.open) nameRef.current?.focus();
  }, [props.open]);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 1) {
      toast.error("Please enter a workspace name");
      return;
    }
    try {
      const workspace = await createMutation.mutateAsync({
        name: trimmed,
        config: getDefaultWorkspaceConfiguration(),
      });
      manager.switchWorkspace(workspace.workspace.id);
      toast.success("Workspace created");
      setName("");
      props.onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to create workspace");
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleCreate();
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent className="flex flex-col max-w-96">
        <DialogTitle>Create new workspace</DialogTitle>
        <Label htmlFor="input-new-workspace-name" className="opacity-80">
          Name
        </Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={onKeyDown}
          ref={nameRef}
          id="input-new-workspace-name"
          placeholder="Workspace name"
        />
        <div className="grid grid-cols-[1fr_1fr] gap-2">
          <Button
            onClick={handleCreate}
            className="transition-opacity duration-75"
            disabled={name.trim().length < 1 || createMutation.isPending}
          >
            {createMutation.isPending ? "Creating…" : "Create workspace"}
          </Button>
          <Button onClick={() => props.onOpenChange(false)} variant={"ghost"}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
