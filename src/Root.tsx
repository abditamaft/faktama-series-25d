import React from "react";
import { Composition } from "remotion";
import demoDataRaw from "./data/demo_scenes.json";
import type { EpisodeData } from "./types/scene";
import { VideoComposition } from "./VideoComposition";

const demoEpisode = demoDataRaw as EpisodeData;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FaktamaDemo"
        component={VideoComposition}
        durationInFrames={demoEpisode.durationInFrames}
        fps={demoEpisode.fps}
        width={demoEpisode.width}
        height={demoEpisode.height}
        defaultProps={{
          episode: demoEpisode,
        }}
      />
    </>
  );
};
