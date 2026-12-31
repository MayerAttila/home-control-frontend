import { api as client } from "../../platform";
export type Target = {
  id: string;
  label: string;
  mounted: boolean;
  free: number | null;
};
export type Release = {
  categoryLanguage?: "hun" | "eng" | null;
  id: string;
  name: string;
  size?: number;
  kind: string;
  seeders?: number;
  running?: boolean;
};
export type Job = {
  id: string;
  name: string;
  target: string;
  stage: string;
  state?: string;
  progress?: number;
  dlspeed?: number;
  upspeed?: number;
  eta?: number;
  uploaded?: number;
  ratio?: number;
  seeding_time?: number;
  size?: number;
  media?: { id: string; season?: number; episode?: number };
};
export type Reply = {
  error?: string;
  demo?: boolean;
  accepted?: boolean;
  id?: string;
  targets?: Target[];
  releases?: Release[];
  jobs?: Job[];
};
export const api = client.releases;
