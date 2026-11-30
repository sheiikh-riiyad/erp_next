import type { Metadata } from "next";
import LoginScreen from "./login-screen";

export const metadata: Metadata = {
  title: "Sign in | ERP Workspace",
  description: "Sign in to your ERP workspace with your username.",
};

export default function LoginPage() {
  return <LoginScreen />;
}
