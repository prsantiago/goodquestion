import type { AnswerParagraph, Claim } from "../domain/evidence.js";
import type { Scene } from "../domain/storyboard.js";
import { Card } from "./components.js";
import { VisualBlockView } from "./story-blocks.js";

export function CitedParagraphs({
  paragraphs,
  claims,
}: {
  paragraphs: AnswerParagraph[];
  claims: Claim[];
}) {
  return (
    <>
      {paragraphs.map((p, idx) => (
        <p className="answer-paragraph" key={idx}>
          {p.text}{" "}
          {p.claimIds.map((id) => {
            const claimIndex = claims.findIndex((c) => c.id === id);
            if (claimIndex < 0) return null;
            return (
              <a className="citation" href={`#${id}`} key={id}>
                [{claimIndex + 1}]
              </a>
            );
          })}
        </p>
      ))}
    </>
  );
}

export function SceneView({
  scene,
  claims,
  sourceTitles,
}: {
  scene: Scene;
  claims: Claim[];
  sourceTitles?: ReadonlyMap<string, string>;
}) {
  return (
    <Card className="scene" id={scene.id}>
      <h2>{scene.title}</h2>
      <CitedParagraphs paragraphs={scene.paragraphs} claims={claims} />
      {scene.visual && (
        <VisualBlockView block={scene.visual} sourceTitles={sourceTitles} />
      )}
      <p className="scene-takeaway">
        <strong>Conclusión de escena:</strong> {scene.takeaway}
      </p>
    </Card>
  );
}
