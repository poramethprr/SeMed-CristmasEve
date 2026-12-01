"use client";

import { useEffect, useMemo, useState } from "react";
import Scene from "./scene/Scene";
import type { Quality } from "./scene/Effects";
import { Presentation } from "./Presentation";
import { SHOTS } from "./scene/Scene";
import { useCommunityTreeId, useTreeData, useUsers, useWishStockings } from "@/hooks/useData";
import { getEventPhase } from "@/lib/eventTime";
import type { Fx } from "@/lib/types";

const SHOT_MS = 9000;
const NOOP = () => {};
const FX: Fx = { kind: "water", nonce: 0 };
const PRESET = { name: "overview" as const, nonce: 0 };
const NO_DRAG = () => false;

/** Big-screen tab: the community tree under a slow cinematic camera, with live stats on the side. */
export default function PresentApp() {
  const communityId = useCommunityTreeId();
  const { tree, decos } = useTreeData(communityId);
  const users = useUsers();
  const wishes = useWishStockings(8);
  const [shot, setShot] = useState(0);
  const [phase] = useState(() => getEventPhase());
  const [quality] = useState<Quality>(() => {
    const saved = localStorage.getItem("xmas.quality2");
    return saved === "low" || saved === "mid" || saved === "high" ? saved : "high";
  });

  useEffect(() => {
    const i = setInterval(() => setShot((s) => (s + 1) % SHOTS.length), SHOT_MS);
    return () => clearInterval(i);
  }, []);

  const close = useMemo(() => () => window.close(), []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-900 text-white">
      <Scene
        tree={tree}
        decos={decos}
        topper="star"
        phase={phase}
        atmosphere="aurora"
        lightMode="warm"
        garland="off"
        preset={PRESET}
        shakeNonce={0}
        fx={FX}
        quality={quality}
        santaNonce={0}
        onSanta={NOOP}
        fullGrown={false}
        placing={false}
        selectedId={null}
        onTreeClick={NOOP}
        canDragDeco={NO_DRAG}
        onDragMove={NOOP}
        onSelectDeco={NOOP}
        onPropMessage={NOOP}
        onOpenWishes={NOOP}
        wishes={wishes}
        director={shot}
      />
      <Presentation communityId={communityId} users={users} onClose={close} />
    </div>
  );
}
