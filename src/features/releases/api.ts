import { bridges } from "../../platform";
export type Target = {
  id: string;
  label: string;
  mounted: boolean;
  free: number | null;
};
export type Release = {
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
type Reply = {
  error?: string;
  demo?: boolean;
  accepted?: boolean;
  id?: string;
  targets?: Target[];
  releases?: Release[];
  jobs?: Job[];
};
export async function api(action: string, input: object = {}): Promise<Reply> {
  try {
    return (await bridges.downloads("media", { action, input })) as Reply;
  } catch {
    return { error: "A médiaszolgáltatás nem elérhető." };
  }
}
