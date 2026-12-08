import type { Metadata } from "next";
import { Editor } from "@/components/cms/Editor";
import { LoginForm } from "@/components/cms/LoginForm";
import { isAuthed } from "@/lib/cms-auth";
import { getSite } from "@/lib/site";
import "./cms.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CMS — Portfolio",
  robots: { index: false, follow: false }
};

export default async function AdminPage() {
  if (!(await isAuthed())) return <LoginForm />;
  const site = await getSite();
  return <Editor initial={site} />;
}
