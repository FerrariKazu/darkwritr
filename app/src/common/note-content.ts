import { NoteCustomization } from "./note-customization";

/**
 * Recursive JSON document structure
 * Represents the hierarchical content of a note
 */
export interface JSONDocument {
  /** Key-value pairs where values can be nested documents */
  [key: string]: JSONDocument
}

/**
 * Complete note content including both document structure and customizations
 * Encapsulates all data needed to render and customize a note
 */
export interface NoteContent {
  /** The structured content of the note */
  contents: JSONDocument;
  /** Customization settings for the note */
  customizations: NoteCustomization;
}