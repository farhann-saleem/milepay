/** What every dashboard scene version receives from the tour (or the preview page). */
export type SceneProps = {
  /** The scene is showing (and has scrolled into view once); off rewinds it to the start. */
  active: boolean;
  /** On screen and the tab is visible; off pauses the timeline where it is. */
  playing: boolean;
  /** Called once the version reaches its last step. */
  onDone?: () => void;
};
