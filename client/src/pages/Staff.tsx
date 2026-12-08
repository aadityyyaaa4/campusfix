import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Check,
  Clock3,
  GraduationCap,
  LockKeyhole,
  LogOut,
  MapPin,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import FlowSteps from "@/components/FlowSteps";
import CollegePicker from "@/components/CollegePicker";

const statuses = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
} as const;
const categories: Record<string, string> = {
  wifi: "Wi-Fi & tech",
  facilities: "Facilities",
  cleanliness: "Cleanliness",
  safety: "Safety",
  classroom: "Classroom",
  other: "Other",
};
const dateLabel = (v: Date | string) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(v));
export default function Staff() {
  const auth = trpc.auth.me.useQuery(undefined, { retry: false });
  const utils = trpc.useUtils();
  const colleges = trpc.campus.colleges.useQuery();
  const [collegeSlug, setCollegeSlug] = useState(
    new URLSearchParams(location.search).get("college") || ""
  );
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [status, setStatus] = useState<"open" | "in_progress" | "resolved">(
    "open"
  );
  const [priority, setPriority] = useState<
    "low" | "medium" | "high" | "urgent"
  >("medium");
  const [team, setTeam] = useState("");
  const [note, setNote] = useState("");
  const [estimate, setEstimate] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (!colleges.data) return;
    if (!colleges.data.some(college => college.slug === collegeSlug))
      setCollegeSlug(colleges.data[0]?.slug ?? "");
  }, [collegeSlug, colleges.data]);
  const isPlatformAdmin = auth.data?.role === "admin";
  const access = trpc.campus.staffAccess.useQuery(
    { collegeSlug },
    { enabled: !!auth.data && !!collegeSlug }
  );
  const authorized = !!access.data;
  const queue = trpc.campus.staffList.useQuery(
    {
      collegeSlug,
      search: search.trim() || undefined,
      status:
        statusFilter === "all"
          ? undefined
          : (statusFilter as "open" | "in_progress" | "resolved"),
      category:
        categoryFilter === "all"
          ? undefined
          : (categoryFilter as
              | "wifi"
              | "facilities"
              | "cleanliness"
              | "safety"
              | "classroom"
              | "other"),
      priority:
        priorityFilter === "all"
          ? undefined
          : (priorityFilter as "low" | "medium" | "high" | "urgent"),
    },
    { enabled: authorized, refetchInterval: 20000 }
  );
  const stats = trpc.campus.analytics.useQuery(
    { collegeSlug },
    { enabled: authorized, refetchInterval: 30000 }
  );
  const detail = trpc.campus.staffDetail.useQuery(
    { collegeSlug, id: selectedId },
    { enabled: authorized && !!selectedId }
  );
  const members = trpc.campus.staffMembers.useQuery(
    { collegeSlug },
    { enabled: authorized && access.data?.role === "manager" }
  );
  useEffect(() => {
    const rows = queue.data ?? [];
    if (!rows.length) {
      setSelectedId("");
      return;
    }
    if (!selectedId || !rows.some(r => r.id === selectedId))
      setSelectedId(rows[0].id);
  }, [queue.data, selectedId]);
  const issue = detail.data?.issue;
  useEffect(() => {
    if (issue) {
      setStatus(issue.status);
      setPriority(issue.priority);
      setTeam(issue.assignedTeam ?? "");
      setNote("");
      setEstimate(
        issue.expectedResolutionAt
          ? String(
              Math.max(
                1,
                Math.ceil(
                  (new Date(issue.expectedResolutionAt).getTime() -
                    Date.now()) /
                    3600000
                )
              )
            )
          : ""
      );
    }
  }, [
    issue?.id,
    issue?.status,
    issue?.priority,
    issue?.assignedTeam,
    issue?.expectedResolutionAt,
  ]);
  const create = trpc.campus.createCollege.useMutation({
    onSuccess: async c => {
      toast.success("College workspace created.");
      setCollegeSlug(c.slug);
      setName("");
      setSlug("");
      await utils.campus.colleges.invalidate();
    },
    onError: e => toast.error(e.message),
  });
  const invite = trpc.campus.addStaff.useMutation({
    onSuccess: async () => {
      toast.success("Staff access granted for that email.");
      setInviteEmail("");
      await utils.campus.staffMembers.invalidate({ collegeSlug });
    },
    onError: e => toast.error(e.message),
  });
  const update = trpc.campus.staffUpdate.useMutation({
    onSuccess: async () => {
      toast.success("Report updated.");
      await Promise.all([
        utils.campus.staffList.invalidate({ collegeSlug }),
        utils.campus.analytics.invalidate({ collegeSlug }),
        utils.campus.staffDetail.invalidate({ collegeSlug, id: selectedId }),
      ]);
    },
    onError: e => toast.error(e.message),
  });
  const logout = trpc.auth.logout.useMutation({
    onSuccess: () => void auth.refetch(),
  });
  function save(e: FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    update.mutate({
      collegeSlug,
      id: selectedId,
      status,
      priority,
      assignedTeam: team.trim() || null,
      note: note.trim() || undefined,
      estimateHours: estimate ? Number(estimate) : null,
    });
  }
  if (auth.isPending)
    return (
      <main className="gate-page">
        <span className="spinner" /> Checking access…
      </main>
    );
  if (!auth.data)
    return (
      <div className="gate-page">
        <div className="gate-card">
          <div className="gate-icon">
            <LockKeyhole />
          </div>
          <div className="eyebrow">COLLEGE STAFF WORKSPACE</div>
          <h1>
            Campus work,
            <br />
            <span>kept in motion.</span>
          </h1>
          <p>
            Sign in with the email address authorized by your college manager.
          </p>
          <button
            className="button button-primary"
            onClick={() => startLogin()}
          >
            Sign in <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  return (
    <div className="staff-shell">
      <aside className="staff-sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <MapPin size={18} />
            <Check size={10} />
          </span>
          <span>
            Campus<span className="brand-accent">Fix</span>
          </span>
        </Link>
        <div className="sidebar-label">COLLEGE WORKSPACE</div>
        <div className="admin-chip">
          <span className="admin-avatar">
            {(auth.data.name || "S")[0].toUpperCase()}
          </span>
          <span>
            <strong>{auth.data.name || "Staff"}</strong>
            <small>{access.data?.role || "Signed in"}</small>
          </span>
        </div>
        <button className="sidebar-signout" onClick={() => logout.mutate()}>
          <LogOut size={15} /> Sign out
        </button>
        <Link href="/" className="sidebar-student-link">
          ← Student reporting site
        </Link>
      </aside>
      <main className="staff-main">
        <div className="staff-topline">
          <div>
            <span className="eyebrow">
              CAMPUS OPERATIONS · TENANT-ISOLATED WORKSPACE
            </span>
            <h1>{access.data?.college.name || "College workspace"}</h1>
            <p>Reports and analytics are scoped to the selected college.</p>
          </div>
          <span className="secure-label">
            <ShieldCheck size={15} /> Membership protected
          </span>
        </div>
        {colleges.data?.length ? (
          <div className="workspace-select">
            <GraduationCap size={17} /> College workspace{" "}
            <CollegePicker
              colleges={colleges.data ?? []}
              value={collegeSlug}
              onChange={selectedSlug => {
                setCollegeSlug(selectedSlug);
                setSelectedId("");
                history.replaceState(
                  null,
                  "",
                  `/staff?college=${encodeURIComponent(selectedSlug)}`
                );
              }}
              ariaLabel="Select staff college workspace"
            />
          </div>
        ) : null}
        {!authorized && isPlatformAdmin && (
          <section className="onboard-card">
            <div className="eyebrow">PLATFORM ADMIN · ONBOARDING</div>
            <h2>Create a college workspace</h2>
            <p>
              Each college shares the app and database but its reports and staff
              access are logically isolated.
            </p>
            <form
              className="onboard-form"
              onSubmit={e => {
                e.preventDefault();
                create.mutate({ name, slug });
              }}
            >
              <input
                required
                minLength={2}
                maxLength={180}
                placeholder="College name"
                value={name}
                onChange={e => setName(e.target.value)}
              />
              <input
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="college-slug"
                value={slug}
                onChange={e =>
                  setSlug(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  )
                }
              />
              <button
                className="button button-primary"
                disabled={create.isPending}
              >
                Create workspace
              </button>
            </form>
          </section>
        )}
        {!authorized && !(isPlatformAdmin && !colleges.data?.length) && (
          <section className="onboard-card">
            <h2>Staff access required</h2>
            <p>
              This account is not assigned to this college. Ask its workspace
              manager to authorize the email address you use to sign in.
            </p>
          </section>
        )}
        {authorized && (
          <>
            <section className="metric-grid">
              <div className="metric-card">
                <div className="metric-caption">OPEN REPORTS</div>
                <strong>{stats.data?.open ?? "—"}</strong>
                <small>Awaiting action</small>
              </div>
              <div className="metric-card">
                <div className="metric-caption">IN PROGRESS</div>
                <strong>{stats.data?.inProgress ?? "—"}</strong>
                <small>Work underway</small>
              </div>
              <div className="metric-card">
                <div className="metric-caption">RESOLVED</div>
                <strong>{stats.data?.resolved ?? "—"}</strong>
                <small>Closed reports</small>
              </div>
              <div className="metric-card">
                <div className="metric-caption">
                  AVG. RESOLUTION <Clock3 size={14} />
                </div>
                <strong>
                  {stats.data?.averageResolutionHours == null
                    ? "—"
                    : `${stats.data.averageResolutionHours}h`}
                </strong>
                <small>From submission to resolution</small>
              </div>
            </section>
            {access.data?.role === "manager" && (
              <section className="invite-card">
                <div>
                  <span className="eyebrow">WORKSPACE ACCESS</span>
                  <h2>Invite college staff</h2>
                  <p>
                    Access is granted to this email; the person signs in through
                    CampusFix OAuth.
                  </p>
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    invite.mutate({ collegeSlug, email: inviteEmail });
                  }}
                >
                  <input
                    type="email"
                    required
                    placeholder="staff@college.edu"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                  />
                  <button
                    className="button button-primary"
                    disabled={invite.isPending}
                  >
                    Authorize email
                  </button>
                </form>
                <div className="staff-email-list">
                  {members.data?.map(m => (
                    <span key={m.email}>
                      {m.email} · {m.role}
                    </span>
                  ))}
                </div>
              </section>
            )}
            <section className="queue-section">
              <div className="queue-header">
                <div>
                  <div className="eyebrow">COLLEGE REPORT INBOX</div>
                  <h2>Issue queue</h2>
                  <p>
                    Update status, estimated resolution, team, and
                    student-visible notes.
                  </p>
                </div>
                <input
                  className="queue-search-input"
                  placeholder="Search reports"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <div className="queue-filters">
                <label className="filter-select">
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All statuses</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </label>
                <label className="filter-select">
                  <select
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                  >
                    <option value="all">All categories</option>
                    <option value="wifi">Wi-Fi & tech</option>
                    <option value="facilities">Facilities</option>
                    <option value="cleanliness">Cleanliness</option>
                    <option value="safety">Safety</option>
                    <option value="classroom">Classroom</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className="filter-select">
                  <select
                    aria-label="Filter by priority"
                    value={priorityFilter}
                    onChange={e => setPriorityFilter(e.target.value)}
                  >
                    <option value="all">All priorities</option>
                    <option value="low">Low</option>
                    <option value="medium">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>
              </div>
              {queue.isPending ? (
                <div className="queue-empty">
                  <span className="spinner" /> Loading reports…
                </div>
              ) : !queue.data?.length ? (
                <div className="queue-empty">
                  <h3>No matching reports</h3>
                  <p>Reports submitted to this college will appear here.</p>
                </div>
              ) : (
                <div className="queue-layout">
                  <div className="issue-list">
                    {queue.data.map(row => (
                      <button
                        key={row.id}
                        className={`issue-row ${row.id === selectedId ? "issue-row-active" : ""}`}
                        onClick={() => setSelectedId(row.id)}
                      >
                        <span className="issue-row-icon">
                          <Wrench size={15} />
                        </span>
                        <span className="issue-row-main">
                          <span className="issue-row-head">
                            <strong>
                              {categories[row.category] || row.category}
                            </strong>
                            <span
                              className={`status-pill status-${row.status}`}
                            >
                              {statuses[row.status]}
                            </span>
                          </span>
                          <span className="issue-row-location">
                            <MapPin size={13} />
                            {row.location}
                          </span>
                          <span className="issue-row-preview">
                            {row.description}
                          </span>
                          <span className="issue-row-bottom">
                            {dateLabel(row.createdAt)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <aside className="issue-detail-panel">
                    {issue ? (
                      <>
                        <div className="detail-top">
                          <div>
                            <span className="eyebrow">REPORT DETAILS</span>
                            <h3>
                              {categories[issue.category] || issue.category}
                            </h3>
                          </div>
                          <span
                            className={`status-pill status-${issue.status}`}
                          >
                            {statuses[issue.status]}
                          </span>
                        </div>
                        <div className="detail-location">
                          <MapPin size={15} />
                          <strong>{issue.location}</strong>
                        </div>
                        <p className="detail-description">
                          {issue.description}
                        </p>
                        <div className="detail-meta">
                          <span>Submitted</span>
                          <span>{dateLabel(issue.createdAt)}</span>
                        </div>
                        <FlowSteps status={issue.status} />
                        <div className="detail-meta">
                          <span>Estimated resolution</span>
                          <strong>
                            {issue.expectedResolutionAt
                              ? dateLabel(issue.expectedResolutionAt)
                              : "Not set"}
                          </strong>
                        </div>
                        <div className="detail-meta">
                          <span>Actual time to resolve</span>
                          <strong>
                            {issue.resolvedAt
                              ? `${((new Date(issue.resolvedAt).getTime() - new Date(issue.createdAt).getTime()) / 3600000).toFixed(1)} hours`
                              : "Pending resolution"}
                          </strong>
                        </div>
                        <form className="update-form" onSubmit={save}>
                          <div className="update-form-title">
                            <h4>Update report</h4>
                            <span>
                              <ShieldCheck size={13} /> College staff
                            </span>
                          </div>
                          <label>
                            Status
                            <select
                              value={status}
                              onChange={e =>
                                setStatus(e.target.value as typeof status)
                              }
                            >
                              <option value="open">Open</option>
                              <option value="in_progress">In progress</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </label>
                          <label>
                            Priority
                            <select
                              value={priority}
                              onChange={e =>
                                setPriority(e.target.value as typeof priority)
                              }
                            >
                              <option value="low">Low</option>
                              <option value="medium">Normal</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </select>
                          </label>
                          <label>
                            Estimated hours to resolution
                            <input
                              type="number"
                              min="1"
                              max="720"
                              placeholder="e.g. 24"
                              value={estimate}
                              onChange={e => setEstimate(e.target.value)}
                            />
                          </label>
                          <label>
                            Assigned campus team
                            <input
                              value={team}
                              onChange={e => setTeam(e.target.value)}
                              placeholder="Facilities"
                            />
                          </label>
                          <label>
                            Student-visible update
                            <textarea
                              rows={3}
                              value={note}
                              onChange={e => setNote(e.target.value)}
                              placeholder="Share progress or resolution details"
                            />
                          </label>
                          <button
                            className="button button-primary update-submit"
                            disabled={update.isPending}
                          >
                            {update.isPending ? "Saving…" : "Save update"}
                            <ArrowRight size={14} />
                          </button>
                        </form>
                        <div className="detail-history">
                          <h4>Activity history</h4>
                          {detail.data?.updates
                            ?.slice()
                            .reverse()
                            .slice(0, 5)
                            .map((event: any, i) => (
                              <div className="detail-event" key={event.id ?? i}>
                                <span className="detail-event-dot" />
                                <div>
                                  <strong>
                                    {event.actorRole === "staff"
                                      ? "College team"
                                      : event.actorRole}
                                  </strong>
                                  <p>{event.note}</p>
                                  <time>{dateLabel(event.createdAt)}</time>
                                </div>
                              </div>
                            ))}
                        </div>
                      </>
                    ) : (
                      <div className="detail-empty">
                        <h3>Select a report</h3>
                      </div>
                    )}
                  </aside>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
