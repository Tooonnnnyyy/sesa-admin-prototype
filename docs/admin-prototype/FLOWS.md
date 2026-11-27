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
    Perm --> PermTabs["Events · Resources · Profiles · Mine"]
    PermTabs --> Req["Request: diff · comments · Approve / Reject"]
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

## 3. Event status (industry-standard lifecycle)

```mermaid
stateDiagram-v2
    [*] --> Pending: request submitted
    Pending --> Rejected: reviewer rejects
    Pending --> Withdrawn: requester withdraws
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

Every member can add, remove, resize and reorder widgets. "Since you last signed in" lists other
members' changes after the previous sign-in.

## 5. Discord and GitHub

```mermaid
sequenceDiagram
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

[PROTOCOL]: Update this header on change, then check CLAUDE.md
