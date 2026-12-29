import React from "react";
import { Composition } from "remotion";
import type { CharacterDefinition } from "./characters/types";
import demoDataRaw from "./data/demo_scenes.json";
import setsPreviewRaw from "./data/sets_preview_v2.json";
import eps01CastRaw from "../episodes/eps-01-hujan-dua-tahun/cast.json";
import eps01DataRaw from "../episodes/eps-01-hujan-dua-tahun/scenes.json";
import eps02CastRaw from "../episodes/eps-02-hujan-dua-tahun/cast.json";
import eps02DataRaw from "../episodes/eps-02-hujan-dua-tahun/scenes.json";
import eps03CastRaw from "../episodes/eps-03-hujan-dua-tahun/cast.json";
import eps03DataRaw from "../episodes/eps-03-hujan-dua-tahun/scenes.json";
import type { EpisodeData } from "./types/scene";
import { VideoComposition } from "./VideoComposition";

const eps01Cast = eps01CastRaw as unknown as Record<string, CharacterDefinition>;
const demoEpisode: EpisodeData = {
  ...(demoDataRaw as EpisodeData),
  storySlug: "hujan_dua_tahun",
  cast: eps01Cast,
};
const eps01Episode: EpisodeData = {
  ...(eps01DataRaw as unknown as EpisodeData),
  storySlug: "hujan_dua_tahun",
  cast: eps01Cast,
};
const eps02Cast = eps02CastRaw as unknown as Record<string, CharacterDefinition>;
const eps02Episode: EpisodeData = {
  ...(eps02DataRaw as unknown as EpisodeData),
  storySlug: "hujan_dua_tahun",
  cast: eps02Cast,
};
const eps03Cast = eps03CastRaw as unknown as Record<string, CharacterDefinition>;
const eps03Episode: EpisodeData = {
  ...(eps03DataRaw as unknown as EpisodeData),
  storySlug: "hujan_dua_tahun",
  cast: eps03Cast,
};
const setsPreviewV2: EpisodeData = {
  ...(setsPreviewRaw as unknown as EpisodeData),
  storySlug: "hujan_dua_tahun",
  cast: eps01Cast,
};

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
          cast: eps01Cast,
        }}
      />
      <Composition
        id="SetsPreviewV2"
        component={VideoComposition}
        durationInFrames={setsPreviewV2.durationInFrames}
        fps={setsPreviewV2.fps}
        width={setsPreviewV2.width}
        height={setsPreviewV2.height}
        defaultProps={{
          episode: setsPreviewV2,
          cast: eps01Cast,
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
          cast: eps01Cast,
        }}
      />
      <Composition
        id="Eps02HujanDuaTahun"
        component={VideoComposition}
        durationInFrames={eps02Episode.durationInFrames}
        fps={eps02Episode.fps}
        width={eps02Episode.width}
        height={eps02Episode.height}
        defaultProps={{
          episode: eps02Episode,
          cast: eps02Cast,
        }}
      />
      <Composition
        id="Eps03HujanDuaTahun"
        component={VideoComposition}
        durationInFrames={eps03Episode.durationInFrames}
        fps={eps03Episode.fps}
        width={eps03Episode.width}
        height={eps03Episode.height}
        defaultProps={{
          episode: eps03Episode,
          cast: eps03Cast,
        }}
      />
    </>
  );
};
