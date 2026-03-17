import { Home, Notebook, Settings, GitBranch } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SidebarItem } from "./sidebar-item";
import { useNavigate } from "react-router-dom";
import SettingsDialog from "../settings/settings-dialog";
import { ZettelkastenSidebar } from "../zettelkasten/zettelkasten-sidebar";
import { useState } from "react";

export function SidebarNavigation() {
  const { t } = useTranslation(undefined, { keyPrefix: "sidebar.button" });
  const nav = useNavigate();
  const [showZettelkasten, setShowZettelkasten] = useState(false);
  
  return (
    <div className="flex flex-col gap-0.5">
      <SidebarItem onClick={() => nav("/")}>
        <Home size={16} />
        <span>{t("home")}</span>
      </SidebarItem>
      <SidebarItem className="hidden">
        <Notebook size={16} />
        <span>{"Journal"}</span>
      </SidebarItem>
      <SidebarItem onClick={() => setShowZettelkasten(!showZettelkasten)}>
        <GitBranch size={16} />
        <span>{"Plan Mode"}</span>
      </SidebarItem>
      {showZettelkasten && (
        <div className="pl-4 pr-2 py-2">
          <ZettelkastenSidebar />
        </div>
      )}
      <SettingsDialog>
        <SidebarItem>
          <Settings size={16} />
          <span>{t("settings")}</span>
        </SidebarItem>
      </SettingsDialog>
    </div>
  );
}
