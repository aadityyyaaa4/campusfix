import { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Wifi,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import FlowSteps from "@/components/FlowSteps";
import CollegePicker from "@/components/CollegePicker";

type Category =
  | "wifi"
  | "facilities"
  | "cleanliness"
  | "safety"
  | "classroom"
  | "other";
type Urgency = "low" | "medium" | "high";

const categories: { id: Category; label: string; icon: typeof Wifi }[] = [
  { id: "wifi", label: "Wi-Fi & tech", icon: Wifi },
  { id: "facilities", label: "Facilities", icon: Building2 },
  { id: "cleanliness", label: "Cleanliness", icon: CheckCircle2 },
  { id: "safety", label: "Safety", icon: ShieldCheck },
  { id: "classroom", label: "Classroom", icon: Wrench },
  { id: "other", label: "Other", icon: MapPin },
];

export default function Home() {
  const colleges = trpc.campus.colleges.useQuery();
  const [collegeSlug, setCollegeSlug] = useState(
    new URLSearchParams(window.location.search).get("college") ?? ""
  );
  const [receiptCollegeSlug, setReceiptCollegeSlug] = useState("");
  const [category, setCategory] = useState<Category>("facilities");
  const [urgency, setUrgency] = useState<Urgency>("medium");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [receiptId, setReceiptId] = useState("");

  useEffect(() => {
    if (!colleges.data) return;
    if (!colleges.data.some(college => college.slug === collegeSlug))
      setCollegeSlug(colleges.data[0]?.slug ?? "");
  }, [collegeSlug, colleges.data]);

  const submitIssue = trpc.campus.submit.useMutation({
    onSuccess: result => {
      setReceiptId(result.id);
      setReceiptCollegeSlug(result.collegeSlug);
      setLocation("");
      setDescription("");
      toast.success("Your report is in the campus queue.");
    },
    onError: error =>
      toast.error(
        error.message || "We couldn’t submit your report. Please try again."
      ),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!collegeSlug) {
      toast.error("Choose your college before submitting a report.");
      return;
    }
    submitIssue.mutate({
      collegeSlug,
      category,
      urgency,
      location: location.trim(),
      description: description.trim(),
    });
  }

  function copyId() {
    navigator.clipboard
      ?.writeText(receiptId)
      .then(() => toast.success("Tracking ID copied."))
      .catch(() => toast.error("Copy failed. Please select the ID."));
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="CampusFix home">
          <span className="brand-mark">
            <MapPin size={18} strokeWidth={2.6} />
            <Check size={10} strokeWidth={3} />
          </span>
          <span>
            Campus<span className="brand-accent">Fix</span>
          </span>
        </Link>
        <div className="topbar-right">
          <Link href="/track" className="nav-link">
            Track a report
          </Link>
          <Link href="/staff" className="nav-link nav-link-staff">
            Staff dashboard <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      <main>
        <section className="hero-wrap">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> CAMPUS OPERATIONS, MADE CLEAR
            </div>
            <h1>
              A better campus
              <br />
              <span>starts with a fix.</span>
            </h1>
            <p className="hero-lede">
              Report the things that need attention. Follow each update from the
              first report to the final fix.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#report-form">
                Report an issue <ArrowRight size={16} />
              </a>
              <Link href="/track" className="button button-soft">
                Track a report
              </Link>
            </div>
            <div className="trust-line">
              <ShieldCheck size={16} /> No account needed to submit or track a
              report.
            </div>
          </div>
          <div className="hero-aside" aria-label="How CampusFix works">
            <div className="aside-topline">
              <span className="live-dot" /> ONE CLEAR PATH
            </div>
            <div className="hero-flow-copy">
              <strong>One report. A visible path to a fix.</strong>
              <small>
                Watch the campus team take it from reported to resolved.
              </small>
            </div>
            <FlowSteps animatedPreview />
            <div className="aside-foot">
              <span className="aside-icon">
                <Clock3 size={16} />
              </span>
              <span>
                <strong>Transparent by design</strong>
                <small>Every update has a place in the report history.</small>
              </span>
            </div>
          </div>
        </section>

        <section className="content-wrap report-section" id="report-form">
          <div className="section-heading">
            <div>
              <div className="eyebrow">START A REPORT</div>
              <h2>What needs fixing?</h2>
              <p>
                Give the campus team enough detail to find the issue and take
                action.
              </p>
            </div>
            <div className="privacy-note">
              <ShieldCheck size={17} />
              <span>
                Keep it simple.
                <br />
                <b>Don’t include personal information.</b>
              </span>
            </div>
          </div>

          <div className="report-grid">
            <div className="form-card">
              {receiptId ? (
                <div className="receipt-state">
                  <div className="success-mark">
                    <Check size={25} />
                  </div>
                  <div className="eyebrow">REPORT RECEIVED</div>
                  <h3>You’re on the list.</h3>
                  <p>
                    Your report is now open for campus staff to review. Save
                    this ID to check progress later.
                  </p>
                  <div className="tracking-id-box">
                    <span>
                      <small>YOUR TRACKING ID</small>
                      <strong>{receiptId}</strong>
                    </span>
                    <button
                      className="icon-button"
                      onClick={copyId}
                      aria-label="Copy tracking ID"
                    >
                      <CheckCircle2 size={17} />
                    </button>
                  </div>
                  <div className="receipt-actions">
                    <Link
                      className="button button-primary"
                      href={`/track?id=${encodeURIComponent(receiptId)}&college=${encodeURIComponent(receiptCollegeSlug)}`}
                    >
                      View report status <ArrowRight size={15} />
                    </Link>
                    <button
                      className="button button-soft"
                      onClick={() => setReceiptId("")}
                    >
                      Submit another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="field-block college-select-block">
                    <label className="field-label" htmlFor="issue-college">
                      <GraduationCap size={14} /> Select your college
                      <span className="required-mark">*</span>
                    </label>
                    <CollegePicker
                      colleges={colleges.data ?? []}
                      value={collegeSlug}
                      onChange={setCollegeSlug}
                      disabled={colleges.isLoading}
                      id="issue-college"
                      ariaLabel="Select your college"
                      placeholder={
                        colleges.isLoading
                          ? "Loading colleges…"
                          : "Choose your college"
                      }
                    />
                    {!colleges.isLoading && !colleges.data?.length && (
                      <span className="field-hint">
                        No Pune engineering colleges could be loaded. Refresh the
                        page or contact the CampusFix administrator.
                      </span>
                    )}
                  </div>
                  <div className="field-block">
                    <label className="field-label">
                      What kind of issue is it?
                      <span className="required-mark">*</span>
                    </label>
                    <div className="category-grid">
                      {categories.map(item => {
                        const Icon = item.icon;
                        return (
                          <button
                            type="button"
                            key={item.id}
                            onClick={() => setCategory(item.id)}
                            className={`category-choice ${category === item.id ? "selected" : ""}`}
                            aria-pressed={category === item.id}
                          >
                            <Icon size={17} />
                            <span>{item.label}</span>
                            {category === item.id && (
                              <Check size={13} className="category-check" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field-block flex-field">
                      <label className="field-label" htmlFor="issue-location">
                        Where is it?<span className="required-mark">*</span>
                      </label>
                      <div className="input-with-icon">
                        <MapPin size={16} />
                        <input
                          id="issue-location"
                          required
                          minLength={2}
                          maxLength={160}
                          value={location}
                          onChange={e => setLocation(e.target.value)}
                          placeholder="e.g. Library, second floor"
                        />
                      </div>
                      <span className="field-hint">
                        Building and room or area is helpful.
                      </span>
                    </div>
                    <div className="field-block urgency-field">
                      <label className="field-label" htmlFor="issue-urgency">
                        Urgency
                      </label>
                      <select
                        id="issue-urgency"
                        value={urgency}
                        onChange={e => setUrgency(e.target.value as Urgency)}
                        className="select-control"
                      >
                        <option value="low">Low — can wait</option>
                        <option value="medium">Normal — soon</option>
                        <option value="high">High — needs attention</option>
                      </select>
                    </div>
                  </div>
                  <div className="field-block">
                    <label className="field-label" htmlFor="issue-description">
                      Describe the issue<span className="required-mark">*</span>
                    </label>
                    <textarea
                      id="issue-description"
                      required
                      minLength={8}
                      maxLength={1200}
                      rows={4}
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="What happened? When did you notice it? Add details that could help the team find it."
                    />
                    <div className="field-hint field-hint-end">
                      {description.length}/1200
                    </div>
                  </div>
                  {submitIssue.error && (
                    <div className="inline-error" role="alert">
                      {submitIssue.error.message}
                    </div>
                  )}
                  <button
                    className="button button-primary submit-button"
                    type="submit"
                    disabled={submitIssue.isPending}
                  >
                    {submitIssue.isPending ? (
                      <span className="spinner" />
                    ) : (
                      <Wrench size={16} />
                    )}{" "}
                    {submitIssue.isPending ? "Sending report…" : "Send report"}{" "}
                    <ArrowRight size={15} />
                  </button>
                  <p className="form-footnote">
                    Reports are linked to a private, hard-to-guess tracking ID.
                    No student account is required.
                  </p>
                </form>
              )}
            </div>

            <aside className="report-side">
              <div className="side-card side-card-tint">
                <span className="side-kicker">WHAT HAPPENS NEXT</span>
                <h3>
                  From report
                  <br />
                  to resolution.
                </h3>
                <div className="mini-timeline">
                  <div className="mini-line" />
                  <div className="mini-event">
                    <span className="mini-dot mini-dot-blue" />
                    <div>
                      <strong>Open</strong>
                      <small>Staff review your report.</small>
                    </div>
                  </div>
                  <div className="mini-event">
                    <span className="mini-dot mini-dot-amber" />
                    <div>
                      <strong>In progress</strong>
                      <small>A campus team is working on it.</small>
                    </div>
                  </div>
                  <div className="mini-event">
                    <span className="mini-dot mini-dot-green" />
                    <div>
                      <strong>Resolved</strong>
                      <small>You can confirm or reopen it.</small>
                    </div>
                  </div>
                </div>
              </div>
              <div className="side-note">
                <div className="side-note-icon">
                  <ShieldCheck size={17} />
                </div>
                <div>
                  <strong>Urgent safety concern?</strong>
                  <p>
                    For immediate danger or emergencies, contact campus security
                    or local emergency services directly.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="value-strip content-wrap">
          <div>
            <span className="value-icon">
              <ClipboardListIcon />
            </span>
            <div>
              <strong>One shared queue</strong>
              <p>Requests reach the teams responsible for campus spaces.</p>
            </div>
          </div>
          <div>
            <span className="value-icon">
              <Clock3 size={19} />
            </span>
            <div>
              <strong>Visible progress</strong>
              <p>Follow updates and history with your tracking ID.</p>
            </div>
          </div>
          <div>
            <span className="value-icon">
              <CheckCircle2 size={19} />
            </span>
            <div>
              <strong>Close the loop</strong>
              <p>Reopen an issue or leave feedback after a resolution.</p>
            </div>
          </div>
        </section>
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

function ClipboardListIcon() {
  return <Wrench size={19} />;
}
