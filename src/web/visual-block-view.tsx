import type { VisualBlock } from "../domain/storyboard.js";
import { GapBridgeSvg } from "./svg-gap-bridge.js";
import { MagnitudeComparisonSvg } from "./svg-magnitude.js";
import { ComparativeMatrixSvg } from "./svg-matrix.js";
import type { VisualBlockProps } from "./svg-palette.js";
import { TensionSplitSvg } from "./svg-tension.js";
import { TrendTrajectorySvg } from "./svg-trend.js";
import { WaffleShareSvg } from "./svg-waffle.js";

export function VisualBlockView({
  block,
  activeFocusIds,
  sourceTitles,
  palette,
}: VisualBlockProps<VisualBlock>) {
  switch (block.kind) {
    case "magnitude_comparison":
      return (
        <MagnitudeComparisonSvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
    case "gap_bridge":
      return (
        <GapBridgeSvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
    case "waffle_share":
      return (
        <WaffleShareSvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
    case "trend_trajectory":
      return (
        <TrendTrajectorySvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
    case "comparative_matrix":
      return (
        <ComparativeMatrixSvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
    case "tension_split":
      return (
        <TensionSplitSvg
          block={block}
          activeFocusIds={activeFocusIds}
          sourceTitles={sourceTitles}
          palette={palette}
        />
      );
  }
}
