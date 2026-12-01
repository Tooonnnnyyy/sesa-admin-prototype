# SESA Admin — UX flows

> L2 | Parent: docs/admin-prototype/README.md
> One page that keeps Events, Communications, Academic, Development and Co-Directors on the same map.
> GitHub renders every diagram below. The FigJam copy is linked in the README.

## 1. Navigation map (three levels)

Level 1 = sidebar. Level 2 = page tabs. Level 3 = record tabs. Every page shows its path
(`Workspace / Events / Career Panel / Registrations`) and a Back button. ⌘K jumps anywhere.

```mermaid
flowchart LR
    Login["Sign in with Discord"] --> Dash["Dashboard"]
    subgraph L1["Level 1 · Sidebar"]
        Dash
        Ev["Events"]
        Perm["Event permission"]
        Res["Resources"]
        Team["Team"]
        Set["Settings"]
    end
    Ev --> EvTabs["Upcoming · Past · Cancelled · All"]
    EvTabs --> EvRec["Event record"]
    EvRec --> EvL3["Details · Registrations · Schedule · Activity · Edit"]
    Perm --> PermTabs["Review queue · My requests · History"]
    PermTabs --> Req["Review modal: diff · comments · Approve / Reject"]
    PermTabs --> EditM["Edit modal: Save draft · Submit for review"]
    Res --> ResTabs["All · Academic · Career · Technical"]
    ResTabs --> ResRec["Resource form"]
    Team --> Teams["Team cards"]
    Teams --> TeamPage["Active · Retired"]
    TeamPage --> Member["Member profile"]
    Set --> SetTabs["General · Roles & permissions · Integrations · Audit log · Data"]
    Dash --> Widgets["Widgets: changelog · review queue · charts · GitHub · Discord"]
```

## 2. Event request → approval → announcement

Events team submits. Communications reviews. Co-Directors can do everything.

```mermaid
flowchart LR
    A["Events member: New event"] --> B{"Has event.create?"}
    B -->|"No"| C["Submit request (change_request: pending)"]
    B -->|"Yes"| G["Saved directly (status Ready)"]
    C --> D["Event permission queue"]
    D --> E{"Communications lead or Co-Director"}
    E -->|"Comment"| F["Thread on request; requester edits or replies"]
    F --> E
    E -->|"Reject + reason"| R["Rejected; requester sees reason"]
    E -->|"Approve"| G
    G --> H["Schedule tab: set go-live or Announce now (5 min undo)"]
    H --> I["Scheduled"]
    I -->|"go-live reached"| J["Live on website + Discord #announcements"]
    J -->|"end time passes"| K["Completed"]
    G -.->|"Cancel event"| X["Cancelled (time recorded)"]
    J -.->|"Cancel event"| X
```

## 2b. Review flow (issue #437, implemented)

Source: [uOttawaSESA/sesa-website#437](https://github.com/uOttawaSESA/sesa-website/issues/437).
Figma: review flow on page 05 ([editable](https://www.figma.com/design/kasjCG1BmPLoU2RkCcTFMB?node-id=63-1121)) with click-throughs for the [member](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=69-1183&starting-point-node-id=69%3A1183&scaling=scale-down) and [approver](https://www.figma.com/proto/kasjCG1BmPLoU2RkCcTFMB?node-id=70-1421&starting-point-node-id=70%3A1421&scaling=scale-down) paths.
Every change request (events, resources, profiles) follows this flow. Modals open over the list
from the URL (`/permission/:id`, `/permission/:id/edit`, `/permission/new?type=`).

```mermaid
flowchart TB
  subgraph MEMBER["Member · My requests"]
    direction TB
    LIST["My requests<br/>Draft · Pending · Approved · Rejected<br/>Pending row: Withdraw → Draft<br/>Draft / Rejected row: Edit"]
    EDIT["Edit modal<br/>Event fields with EN / FR tabs<br/>Inline validation on submit<br/>Reviewer's note banner when Rejected"]
    DISCARD["Discard changes?<br/>Keep editing · Discard"]
    LIST -->|"New request / Edit"| EDIT
    EDIT -->|"Save draft"| LIST
    EDIT -->|"Discard (unsaved edits)"| DISCARD
    DISCARD -->|"Keep editing"| EDIT
    DISCARD -->|"Discard"| LIST
  end
  subgraph APPROVER["Approver · Review queue"]
    direction TB
    QUEUE["Review queue<br/>Pending I may review · search · All / Events / Resources / Profiles"]
    REVIEW["Review modal<br/>Current vs proposed (changes highlighted)<br/>Requester + timestamp · comments<br/>Own request: read-only + Needs co-director<br/>Conflict banner when the record moved"]
    REJECT["Reject dialog<br/>Note to requester (required)"]
    APPROVE["Approve dialog<br/>Sync to Discord (events, profiles)"]
    QUEUE -->|"Open request"| REVIEW
    REVIEW -->|"Reject"| REJECT
    REVIEW -->|"Approve"| APPROVE
  end
  EDIT -.->|"Submit for review → Pending"| QUEUE
  REJECT -.->|"Rejected + note"| LIST
  APPROVE -.->|"Toast: Approved · live"| LIST
  APPROVE -.->|"Toast: Conflict · stays pending"| REVIEW
  APPROVE -.->|"Toast: Discord sync failed · Retry"| LIST
```

Rules behind the flow:

- **Draft** is saved without validation. **Submit for review** validates (EN and FR) and moves to Pending.
- **Withdraw** moves Pending back to Draft. **Save draft** on a Rejected request keeps the reviewer's note on screen; **Submit** moves the note into the comment thread. Only the requester can **Delete draft**.
- **No self-review.** A reviewer sees their own request read-only; a co-director decides it.
- **Conflict.** An update request stores `base`, the record's values for the changed fields at submit time. Approve compares `base` with the live record; any difference stops the approval and the request stays Pending. The requester edits and resubmits (new `base`), or the reviewer rejects.
- **Approve changes the record by the payload only.** The Sync to Discord toggle starts at the requester's channel choice and only decides whether the bot posts now.
- **Discord offline.** The approval still applies. The request keeps `sync_failed_at`, shows "Not posted to Discord" in History, and the approver can Retry from the review modal after the bot reconnects.
- **History** shows the viewer's own requests, requests they review, or everything with `audit.view`. Decided requests compare the submitted `base` with the proposed values.
- **Unsaved edits** survive in-app links, browser Back and tab close until the user confirms.

## 3. Event status (industry-standard lifecycle)

```mermaid
stateDiagram-v2
    [*] --> Draft: save draft
    [*] --> Pending: submit for review
    Draft --> Pending: submit for review
    Pending --> Draft: requester withdraws
    Pending --> Pending: approve on conflict
    Pending --> Rejected: reviewer rejects (note)
    Rejected --> Draft: requester edits
    Rejected --> Pending: requester resubmits
    Pending --> Ready: reviewer approves
    Ready --> Scheduled: go-live set
    Scheduled --> Ready: announcement cancelled
    Scheduled --> Live: go-live reached
    Ready --> Live: announce now
    Live --> Completed: event ends
    Ready --> Cancelled
    Scheduled --> Cancelled
    Live --> Cancelled
    Cancelled --> Ready: restored
```

Registration statuses: `Registered → Checked in`, `Registered → Cancelled (cancelledAt)`, `Waitlist → Registered`.

## 4. Who sees what (default dashboards)

| Team | Opens on | Can decide |
|---|---|---|
| Co-Directors | Key numbers, changelog, review queue, registrations, team chart, Discord, GitHub | Everything; grants extra permissions |
| Communications | Changelog, review queue, announcement schedule, registrations, Discord | Lead: approve events, schedule announcements |
| Events (logistics) | Changelog, my requests, upcoming events with seat fill, registrations | Lead: change location directly; all: manage registrations |
| Academic | Changelog, review queue, resources by category, my requests | Lead: approve resources |
| Development | Changelog, GitHub PRs and commits, Discord bot, recent activity | Lead: read the audit log |

Settings tabs by department: General (everyone) · Roles & permissions (Co-Directors) · Integrations and Data (Development, Co-Directors) · Audit log (audit access). Widgets and ⌘K follow the same scope: `settingsTabsFor()` and `widgetsFor()` in `permissions.ts`.

Every member can add, remove, resize and reorder the widgets their department allows. "Since you last signed in" lists other
members' changes after the previous sign-in.

## 5. Discord and GitHub

```mermaid
sequenceDiagram
    %% Pending decision 9: the bot reading audit_log may be replaced by direct posts.
    participant M as Member
    participant P as Admin panel
    participant DB as Postgres (audit_log)
    participant Bot as SESA Discord bot
    participant GH as GitHub
    M->>P: Approve / edit / grant
    P->>DB: Write change + audit row (same transaction)
    Bot->>DB: Read undelivered rows
    Bot-->>Bot: Post to co-directors log channel
    Bot-->>Bot: Post approved events to announcements
    GH-->>Bot: PR and commit webhooks to repo-updates
    P->>GH: Read PRs and commits for the Development dashboard
```

## 6. Decisions that need the team

1. **Who drafts events.** Brainstorm: Communications members draft. Feedback: Events team submits. The prototype lets both propose; Communications lead and Co-Directors approve.
2. **Comment threads.** Upstream `change_requests` has one `review_note`. Threads need a `change_request_comments` table.
3. **Registrations.** No upstream table yet. Proposed `event_registrations` (status, registered_at, cancelled_at, checked_in_at).
4. **Custom teams.** `team_key_enum` is fixed. Adding a team in the panel needs a migration or a `teams` table.
5. **Cancelled events.** Upstream has `event.delete` only. Proposed `cancelled_at` keeps history.
6. **Draft status (#437).** Upstream `change_request_status` is pending/approved/rejected/withdrawn. The flow needs `draft`; Withdraw returns to Draft, so `withdrawn` is no longer used.
7. **Conflict check (#437).** Proposed `change_requests.base jsonb`: the record's values for the payload fields at submit time. Approve compares it with the live row in the same transaction.
8. **Self-review (#437).** `can()` needs the request's `requester_id`: nobody decides their own request.
9. **Audit log vs Discord (Jeff, 2026-11-17).** Keep `audit_log` (History and Activity read it) with a 7-day retention job, or let the bot post directly and drop the table. Owner: #436.
10. **Permission identifiers as a TS enum** in the shared package. The prototype's string union maps 1:1. Owner: #435.
11. **Where `can()` lives.** Permission and requester checks move into the auth package, not `api/admin`. Owner: #431 / #435.
12. **Undo applied changes (Asad, 2026-10-02).** The prototype covers diff before approve and Withdraw. Reverting an applied change would create a reverse change request (base = current, payload = previous). Decide if v1 needs it.
13. **Sync failure column.** Proposed `change_requests.sync_failed_at timestamptz` so a failed Discord post survives and can be retried.
14. **Figma home.** After approval, copy page 05 and its components into the SESA org admin file (or move the file into the org) to close #437.

[PROTOCOL]: Update this header on change, then check CLAUDE.md
