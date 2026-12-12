import type { Metadata } from "next";
import Editor from "@/components/Editor";
import { getDbTopics } from "@/lib/db-content";
import { sampleTopics } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Write" };
export const dynamic = "force-dynamic";

export default async function WritePage() {
  const dbTopics = await getDbTopics(20);
  const topics = dbTopics ? dbTopics.map((t) => t.name) : sampleTopics;
  return <Editor topics={topics} />;
}
