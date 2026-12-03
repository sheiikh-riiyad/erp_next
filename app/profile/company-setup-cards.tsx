"use client";

import Link from "next/link";
import { useBusinessListSnapshot } from "./business-list-storage";
import { businessLists } from "./business-list-data";
import { useWorkspacePermissions } from "../lib/permissions";

export default function CompanySetupCards() {
  const permissions = useWorkspacePermissions();
  return (
    <section className="company-setup-section" aria-labelledby="company-setup-heading">
      <div className="company-setup-heading">
        <div>
          <p className="import-eyebrow">BUSINESS SETUP</p>
          <h2 id="company-setup-heading">Your business lists</h2>
          <p>Open a list to view and manage its entries.</p>
        </div>
      </div>
      <div className="company-setup-grid">
        {businessLists.map((list) => <BusinessListCard key={list.id} list={list} />)}
      </div>
      <p className="company-setup-note">
        These lists are saved in the desktop database and are available in your transaction forms.
      </p>
      {permissions.canCreateUser && <div className="company-users-setup">
        <div className="company-setup-heading">
          <div>
            <p className="import-eyebrow">WORKSPACE</p>
            <h2>User management</h2>
            <p>Create and edit the user profiles used in this workspace.</p>
          </div>
        </div>
        <Link className="company-setup-card company-user-card" href="/user">
          <div className="company-setup-card-top">
            <span className="company-setup-icon" aria-hidden="true">◎</span>
            <span className="company-setup-status">Manage users <span aria-hidden="true">→</span></span>
          </div>
          <h3>Users</h3>
          <p>Add a user profile or update an existing one.</p>
          <span className="company-setup-open">Open user management</span>
        </Link>
      </div>}
    </section>
  );
}

function BusinessListCard({ list }: { list: (typeof businessLists)[number] }) {
  const snapshot = useBusinessListSnapshot(list.id);

  return (
    <Link className="company-setup-card" href={`/profile/${list.id}`}>
      <div className="company-setup-card-top">
        <span className="company-setup-icon" aria-hidden="true">{list.icon}</span>
        <span className="company-setup-status">Manage list <span aria-hidden="true">→</span></span>
      </div>
      <h3>{list.title}</h3>
      <p>{list.detail}</p>
      <strong className="company-setup-value">{snapshot.items.length} items</strong>
      <span className="company-setup-open">Open {list.title.toLowerCase()}</span>
    </Link>
  );
}
