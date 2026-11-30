import { decisionOf } from "@/features/screening/screening";
import { stageLabels, type Stage } from "@/features/prototype/model";

/**
 * Process chip (Ciepły terminal rule 2a): neutral until the recruiter decides, then a tinted decision
 * chip (zaproszony / wstrzymany / odrzucony). Shared by list rows and record headers.
 */
export function StageChip({ stage }: { stage: Stage }) {
  const decision = decisionOf(stage);
  if (!decision || decision.tone === "neutral")
    return <span className="ct-chip">{(decision?.label ?? stageLabels[stage]).toLowerCase()}</span>;
  return <span className={`ct-chip ct-chip--${decision.tone}`}>{decision.label}</span>;
}
