import { HeaderbarButton } from "@/components/headerbar-button";
import StylePopover from "../editor/style-popover";
import FavoriteToggle from "./favorite-toggle";
import { Brush, Sparkles } from "lucide-react";
import EditorMenu from "../editor/editor-menu";
import { useNavigate } from "react-router-dom";

export default function Toolbar() {
  const navigate = useNavigate();
  return <div className="flex gap-1">
    <FavoriteToggle />
    <StylePopover>
      <HeaderbarButton>
        <Brush
          size={20}
        />
      </HeaderbarButton>
    </StylePopover>
    <EditorMenu /> 
    <HeaderbarButton title="AI Demo" onClick={() => navigate('/demo')}>
      <Sparkles size={20} />
    </HeaderbarButton>
  </div>
}
