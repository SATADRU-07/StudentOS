export type PreviewState = "ready" | "loading" | "empty";

export type ModuleAccent = "purple" | "cyan";

export type ModuleStage = "active" | "planned";

export interface WorkspaceModuleDescriptor {
  id: string;
  title: string;
  summary: string;
  emptyTitle: string;
  emptyDescription: string;
  accent: ModuleAccent;
  status: ModuleStage;
}

export interface WorkspaceFoundationInfo {
  appName: string;
  tagline: string;
  environment: string;
  phaseLabel: string;
}
