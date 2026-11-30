import type { Metadata } from "next";
import UserManager from "./user-manager";

export const metadata: Metadata = {
  title: "Users | Your Company Name",
  description: "Create and edit user profiles for this workspace.",
};

export default function UserPage() {
  return <UserManager />;
}
