import { createContext, useContext, useRef, type ReactNode } from "react";

export type MapSelection = { kind: "manholes" | "segments"; id: string };
type MapState = {
  selection: MapSelection | null;
  view: { center: [latitude: number, longitude: number]; zoom: number } | null;
};

const ProjectMapState = createContext<Map<string, MapState> | null>(null);

// Keep map state above the page routes, so changing layout doesn't lose the
// selection or viewport. Each project has its own state for this signed-in session.
export function ProjectMapStateProvider({ children }: { children: ReactNode }) {
  const states = useRef(new Map<string, MapState>());
  return <ProjectMapState.Provider value={states.current}>{children}</ProjectMapState.Provider>;
}

export function useProjectMapState(projectPath: string) {
  const states = useContext(ProjectMapState);
  if (!states) throw new Error("ProjectMapStateProvider is required.");
  let state = states.get(projectPath);
  if (!state) {
    state = { selection: null, view: null };
    states.set(projectPath, state);
  }
  return state;
}
