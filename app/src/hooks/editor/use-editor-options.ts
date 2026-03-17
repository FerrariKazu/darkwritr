import { ImageExtensionConfig } from "@/features/editor/extensions/image/image-config";
import { useCenteredLayout } from "../layout/use-centered-layout";
import { DarkwriteAPIClient } from "@/api/api-client";
import { useLocalStore } from "@/context/local-state";
import { useSettings } from "@/query/use-settings";
import { useEditorStore } from "@/context/editor-store";
import { CSSProperties } from "react";
import { FONT_CSS_VARIABLES, FontStyle } from "@/common/note-customization";

/**
 * Custom hook for managing editor configuration and options
 * Provides image upload configuration, styling, and layout settings
 * 
 * @param isWidePage - Whether the editor should use wide page layout
 * @returns Object containing editor configuration options
 */
export function useEditorConfiguration(isWidePage: boolean = false) {
  // Calculate editor width based on layout preferences
  const editorWidth = useCenteredLayout(isWidePage ? 0 : 984);
  
  // Get current note customizations from editor store
  const customizations = useEditorStore((store) => store.customizations);
  
  // Get current workspace ID for image uploads
  const workspaceId = useLocalStore((store) => store.workspaceId);
  
  /**
   * Configuration for image extension
   * Handles both ArrayBuffer and File uploads
   */
  const imageUploadConfiguration: ImageExtensionConfig = {
    /**
     * Save ArrayBuffer data as an embedded resource
     * @param buffer - Image data as File (despite the name, this is actually a File type)
     * @param fileType - MIME type of the image
     * @returns Embed ID or empty string
     */
    saveArrayBuffer: async (buffer: File, fileType: string) => {
      try {
        const response = await DarkwriteAPIClient.embed.create({
          file: buffer,
          fileType: fileType,
          workspaceId,
        });
        return response.embed?.id ?? "";
      } catch (error) {
        console.error("Failed to save image buffer:", error);
        return "";
      }
    },
    
    /**
     * Upload a File object as an embedded resource
     * @param file - Image file to upload
     * @returns Embed ID or empty string
     */
    uploadFile: async (file: File) => {
      try {
        const response = await DarkwriteAPIClient.embed.create({
          file,
          fileType: file.type,
          workspaceId,
        });
        return response.embed?.id ?? "";
      } catch (error) {
        console.error("Failed to upload image file:", error);
        return "";
      }
    },
  };
  
  // Get code indentation size from user settings
  const indentSize = useSettings().data.editor.codeIndentSize;
  
  // Build CSS styles based on note customizations
  const editorStyles: CSSProperties = {};
  
  // Set font family based on customizations
  editorStyles.fontFamily =
    customizations.font === FontStyle.CUSTOM
      ? (customizations.customFont ?? `var(${FONT_CSS_VARIABLES.custom})`)
      : customizations.font
        ? `var(${FONT_CSS_VARIABLES[customizations.font]})`
        : `var(${FONT_CSS_VARIABLES.sans})`;

  // Apply background color if customized
  if (customizations.backgroundColor) {
    editorStyles.background = customizations.backgroundColor;
  }
  
  // Apply text color if customized
  if (customizations.textColor) {
    editorStyles.color = customizations.textColor;
    // @ts-expect-error assigning CSS variable to React.CSSProperties
    editorStyles["--dw-editor-foreground"] = customizations.textColor;
  }
  
  return { 
    editorWidth, 
    imageUploadConfiguration, 
    indentSize, 
    editorStyles 
  };
}