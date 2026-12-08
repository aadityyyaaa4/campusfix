import {
  Check,
  CircleDot,
  ClipboardList,
  Wrench,
  CheckCheck,
} from "lucide-react";

type ReportStatus = "open" | "in_progress" | "resolved";

const steps = [
  { id: "open", label: "Reported", icon: ClipboardList },
  { id: "in_progress", label: "In progress", icon: Wrench },
  { id: "resolved", label: "Resolved", icon: CheckCheck },
] as const;

export default function FlowSteps({
  status = "open",
  animatedPreview = false,
}: {
  status?: ReportStatus;
  animatedPreview?: boolean;
}) {
  const active = Math.max(
    0,
    steps.findIndex(step => step.id === status)
  );
  const progress = active === 0 ? 0 : active === 1 ? 50 : 100;
  return (
    <div
      className={`flow-steps flow-step-${status} ${animatedPreview ? "flow-preview" : ""}`}
      role="img"
      aria-label={`Report journey: ${steps.map((step, index) => `${step.label}${index <= active ? ", complete" : ""}`).join("; ")}`}
    >
      <div className="flow-track">
        <span className="flow-track-fill" style={{ width: `${progress}%` }} />
        <span className="flow-pulse" style={{ left: `${progress}%` }} />
      </div>
      {steps.map((step, index) => {
        const Icon = step.icon;
        const complete = index < active || status === "resolved";
        const current = index === active;
        return (
          <div
            className={`flow-step ${complete ? "is-complete" : ""} ${current ? "is-current" : ""}`}
            key={step.id}
          >
            <span className="flow-step-icon">
              {complete ? (
                <Check size={17} strokeWidth={2.5} />
              ) : current ? (
                <Icon size={17} />
              ) : (
                <CircleDot size={16} />
              )}
            </span>
            <span className="flow-step-label">{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
