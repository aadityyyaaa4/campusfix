import { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import FlowSteps from "@/components/FlowSteps";
import CollegePicker from "@/components/CollegePicker";

const statusLabel: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
};
const categoryLabel: Record<string, string> = {
  wifi: "Wi-Fi & tech",
  facilities: "Facilities",
  cleanliness: "Cleanliness",
  safety: "Safety",
  classroom: "Classroom",
  other: "Other",
};
function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function Track() {
  const initialId = new URLSearchParams(window.location.search).get("id") ?? "";
  const colleges = trpc.campus.colleges.useQuery();
  const [collegeSlug, setCollegeSlug] = useState(
    new URLSearchParams(window.location.search).get("college") ?? ""
  );
  const [inputId, setInputId] = useState(initialId);
  const [lookupId, setLookupId] = useState(initialId.trim());
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!colleges.data) return;
    if (!colleges.data.some(college => college.slug === collegeSlug))
      setCollegeSlug(colleges.data[0]?.slug ?? "");
  }, [collegeSlug, colleges.data]);
  const utils = trpc.useUtils();
  const report = trpc.campus.track.useQuery(
    { collegeSlug, id: lookupId },
    {
      enabled: lookupId.length >= 8 && !!collegeSlug,
      refetchInterval: lookupId ? 15000 : false,
      retry: false,
    }
  );
  const reopen = trpc.campus.reopen.useMutation({
    onSuccess: async () => {
      toast.success("Report reopened for staff review.");
      await utils.campus.track.invalidate({ collegeSlug, id: lookupId });
    },
  });
  const sendFeedback = trpc.campus.feedback.useMutation({
    onSuccess: async () => {
      toast.success("Thanks for closing the loop.");
      setFeedback("");
      await utils.campus.track.invalidate({ collegeSlug, id: lookupId });
    },
  });

  useEffect(() => {
    if (initialId) setLookupId(initialId.trim());
  }, [initialId]);
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = inputId.trim();
    setLookupId(normalized);
    if (normalized)
      window.history.replaceState(
        null,
        "",
        `/track?id=${encodeURIComponent(normalized)}&college=${encodeURIComponent(collegeSlug)}`
      );
  }

  const issue = report.data?.issue;
  const updates = report.data?.updates ?? [];
  const status = issue?.status ?? "open";

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <MapPin size={18} />
            <Check size={10} />
          </span>
          <span>
            Campus<span className="brand-accent">Fix</span>
          </span>
        </Link>
        <div className="topbar-right">
          <Link href="/" className="nav-link">
            <ArrowLeft size={14} /> Report an issue
          </Link>
          <Link href="/staff" className="nav-link nav-link-staff">
            Staff dashboard <ArrowRight size={14} />
          </Link>
        </div>
      </header>
      <main className="track-page content-wrap">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> REPORT TRANSPARENCY
        </div>
        <h1 className="track-title">
          Your report,
          <br />
          <span>with a clear next step.</span>
        </h1>
        <p className="track-lede">
          Enter the tracking ID you received when you submitted the issue.
          Status updates refresh automatically.
        </p>
        <form className="lookup-form" onSubmit={search}>
          <label className="track-college-label">College workspace</label>
          <CollegePicker
            colleges={colleges.data ?? []}
            value={collegeSlug}
            onChange={setCollegeSlug}
            disabled={colleges.isLoading}
            ariaLabel="Select college workspace"
          />
          <div className="lookup-input">
            <Search size={18} />
            <input
              aria-label="Tracking ID"
              value={inputId}
              onChange={e => setInputId(e.target.value)}
              minLength={8}
              maxLength={32}
              placeholder="Enter your tracking ID"
              required
            />
            <button className="button button-primary" type="submit">
              Find report <ArrowRight size={15} />
            </button>
          </div>
          <p className="field-hint">
            Your tracking ID is case-sensitive. It is the only information
            needed to retrieve this report.
          </p>
        </form>

        {!lookupId && (
          <div className="track-empty">
            <div className="empty-icon">
              <Search size={22} />
            </div>
            <h2>Have a tracking ID?</h2>
            <p>
              It was shown after your report was submitted. Enter it above to
              see the latest status and activity.
            </p>
            <Link href="/" className="button button-soft">
              Submit a new report <ArrowRight size={15} />
            </Link>
          </div>
        )}
        {lookupId && report.isPending && (
          <div className="track-state">
            <span className="spinner" /> Looking up your report…
          </div>
        )}
        {lookupId && report.isError && (
          <div className="track-error">
            <ShieldCheck size={18} />
            <div>
              <strong>We couldn’t find that report.</strong>
              <p>
                Check the tracking ID and try again. It needs to match the ID
                shown when you submitted the report.
              </p>
            </div>
          </div>
        )}
        {lookupId && report.data && !issue && (
          <div className="track-error">
            <Search size={18} />
            <div>
              <strong>No report matches that ID.</strong>
              <p>Check the ID for typos, then try again.</p>
            </div>
          </div>
        )}

        {issue && (
          <section className="tracking-card" aria-live="polite">
            <div className="tracking-card-head">
              <div>
                <span className="eyebrow">CAMPUS ISSUE</span>
                <h2>{categoryLabel[issue.category] ?? "Campus issue"}</h2>
              </div>
              <span className={`status-pill status-${issue.status}`}>
                {statusLabel[issue.status]}
              </span>
            </div>
            <div className="issue-summary">
              <FlowSteps status={issue.status} />
              <div className="resolution-time-grid">
                <div>
                  <span>STAFF ESTIMATE</span>
                  <strong>
                    {issue.expectedResolutionAt && issue.status !== "resolved"
                      ? `By ${formatDate(issue.expectedResolutionAt)}`
                      : issue.status === "resolved"
                        ? "Completed"
                        : "Not estimated yet"}
                  </strong>
                </div>
                <div>
                  <span>ACTUAL TIME TO RESOLVE</span>
                  <strong>
                    {issue.resolvedAt
                      ? (() => {
                          const hours =
                            (new Date(issue.resolvedAt).getTime() -
                              new Date(issue.createdAt).getTime()) /
                            3600000;
                          return hours < 1
                            ? `${Math.max(1, Math.round(hours * 60))} minutes`
                            : hours < 48
                              ? `${hours.toFixed(1)} hours`
                              : `${(hours / 24).toFixed(1)} days`;
                        })()
                      : "Shown when resolved"}
                  </strong>
                </div>
              </div>
              <div className="issue-location">
                <MapPin size={16} />
                <strong>{issue.location}</strong>
              </div>
              <p>{issue.description}</p>
              <div className="issue-meta">
                <span>
                  <Clock3 size={14} /> Submitted {formatDate(issue.createdAt)}
                </span>
                <span className={`priority-label priority-${issue.priority}`}>
                  Priority: {issue.priority}
                </span>
              </div>
            </div>
            <div className="tracking-id-inline">
              <span>TRACKING ID</span>
              <strong>{issue.id}</strong>
              <button
                className="text-icon-button"
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(issue.id)
                    .then(() => toast.success("Tracking ID copied."))
                }
              >
                <Copy size={14} /> Copy
              </button>
            </div>
            <div className="history-section">
              <div className="history-title">
                <div>
                  <h3>Activity history</h3>
                  <p>Updates from the campus team appear here.</p>
                </div>
                <span className="refresh-label">
                  <span className="refresh-dot" /> Live refresh
                </span>
              </div>
              {updates.length ? (
                <div className="history-list">
                  {updates.map((event: any, index: number) => (
                    <div
                      className="history-event"
                      key={event.id ?? `${event.createdAt}-${index}`}
                    >
                      <span
                        className={`history-marker ${event.status === "resolved" ? "marker-green" : event.status === "in_progress" ? "marker-amber" : ""}`}
                      >
                        {event.status === "resolved" ? (
                          <Check size={12} />
                        ) : (
                          <span />
                        )}
                      </span>
                      <div className="history-content">
                        <div className="history-event-top">
                          <strong>
                            {event.status
                              ? (statusLabel[event.status] ?? "Update")
                              : "Note"}
                          </strong>
                          <time>{formatDate(event.createdAt)}</time>
                        </div>
                        <p>{event.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty-history">
                  Your report has been received and is waiting for a staff
                  update.
                </p>
              )}
            </div>
            {issue.status === "resolved" && (
              <div className="close-loop-panel">
                <div className="close-loop-copy">
                  <h3>Did the fix work?</h3>
                  <p>
                    If the issue is still there, reopen it for the campus team.
                    Or leave a short note about the resolution.
                  </p>
                </div>
                {!issue.feedback ? (
                  <form
                    className="feedback-form"
                    onSubmit={e => {
                      e.preventDefault();
                      if (feedback.trim())
                        sendFeedback.mutate({
                          collegeSlug,
                          id: issue.id,
                          feedback: feedback.trim(),
                        });
                    }}
                  >
                    <textarea
                      value={feedback}
                      maxLength={500}
                      onChange={e => setFeedback(e.target.value)}
                      placeholder="Optional feedback about the resolution"
                      rows={2}
                    />
                    <div className="feedback-actions">
                      <button
                        type="button"
                        className="button button-soft"
                        disabled={reopen.isPending}
                        onClick={() =>
                          reopen.mutate({ collegeSlug, id: issue.id })
                        }
                      >
                        <RotateCcw size={14} /> Reopen issue
                      </button>
                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={!feedback.trim() || sendFeedback.isPending}
                      >
                        {sendFeedback.isPending ? "Sending…" : "Send feedback"}{" "}
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="feedback-saved">
                    <CheckCircle2 size={16} /> Feedback received: “
                    {issue.feedback}”
                  </div>
                )}
              </div>
            )}
            <div className="tracking-card-foot">
              <span>
                <ShieldCheck size={15} /> No personal details are shown on this
                tracking page.
              </span>
              <Link href="/" className="text-link">
                Report another issue <ArrowRight size={14} />
              </Link>
            </div>
          </section>
        )}
        <div className="track-help">
          <Wrench size={16} />
          <span>
            For immediate danger or an emergency, contact campus security or
            local emergency services directly.
          </span>
        </div>
      </main>
      <footer className="site-footer">
        <Link href="/" className="brand brand-small">
          <span className="brand-mark">
            <MapPin size={15} />
            <Check size={8} />
          </span>
          <span>
            Campus<span className="brand-accent">Fix</span>
          </span>
        </Link>
        <span>Campus operations, made clearer.</span>
        <Link href="/staff" className="footer-staff">
          For campus teams <ArrowRight size={13} />
        </Link>
      </footer>
    </div>
  );
}
