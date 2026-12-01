export type ItemType =
  | "bauble" | "candy_cane" | "star" | "gift" | "bell"
  | "bow" | "snowflake" | "pinecone" | "gingerbread" | "heart"
  | "icicle" | "angel" | "candy" | "snowman";
export type OrnSize = "s" | "m" | "l";
export type OrnFinish = "g" | "m" | "t"; // glossy / matte / glitter

export interface DbUser {
  id: string;
  display_name: string;
  last_watered_at: string | null;
  last_fertilized_at: string | null;
}

export type TopperType = "star" | "angel" | "snowflake" | "bow" | "heart" | "crown";

export interface DbTree {
  id: string;
  type: "community" | "personal";
  owner_id: string | null;
  water_count: number;
  fertilizer_count: number;
  votes_count: number;
  day_key?: string | null;
  day_effort?: number;
  shake_count?: number;
  topper?: TopperType;
}

export interface DbDeco {
  id: string;
  tree_id: string;
  user_id: string;
  item_type: ItemType;
  color: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  cheers_count: number;
}

export interface DbWish {
  id: string;
  user_id: string;
  message: string;
  stocking_color: string;
  cheers_count: number;
  created_at: string;
  design?: unknown;
  photo?: string | null;
}

export type LightMode = "off" | "warm" | "blink" | "rainbow";
export type Atmosphere = "day" | "night" | "aurora";
export type CameraPresetName = "overview" | "tree" | "wishes" | "reset";
export type Tool = { type: ItemType; color: string; size: OrnSize; finish: OrnFinish };
export type GarlandMode = "off" | "gold" | "silver" | "red";
export type Fx = { kind: "water" | "fertilize"; nonce: number };
