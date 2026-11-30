import type { Metadata } from "next";
import ContactsRegister from "./contacts-register";

export const metadata: Metadata = {
  title: "Suppliers & Customers | Your Company Name",
  description: "Manage supplier and customer contacts and view their ledgers.",
};

export default function ContactsPage() {
  return <ContactsRegister />;
}
