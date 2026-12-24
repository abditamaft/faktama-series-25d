import React from "react";
import { Composition } from "remotion";
import demoDataRaw from "./data/demo_scenes.json";
import eps01DataRaw from "../episodes/eps-01-hujan-dua-tahun/scenes.json";
import type { EpisodeData } from "./types/scene";
import { VideoComposition } from "./VideoComposition";

const demoEpisode = demoDataRaw as EpisodeData;
const eps01Episode = eps01DataRaw as unknown as EpisodeData;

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
      <Composition
        id="Eps01HujanDuaTahun"
        component={VideoComposition}
        durationInFrames={eps01Episode.durationInFrames}
        fps={eps01Episode.fps}
        width={eps01Episode.width}
        height={eps01Episode.height}
        defaultProps={{
          episode: eps01Episode,
        }}
      />
    </>
  );
};
