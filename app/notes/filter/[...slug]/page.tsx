import type { Metadata } from "next";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { fetchNotes } from "@/lib/api/notes";
import type { NoteTag } from "@/types/note";
import NotesClient from "./Notes.client";

export const dynamic = "force-dynamic";

interface NotesPageProps {
  params: Promise<{ slug: string[] }>;
}

const tags: NoteTag[] = ["Todo", "Work", "Personal", "Meeting", "Shopping"];

export async function generateMetadata({
  params,
}: NotesPageProps): Promise<Metadata> {
  const { slug } = await params;
  const selectedTag = slug[0];

  if (
    slug.length !== 1 ||
    (selectedTag !== "all" && !tags.includes(selectedTag as NoteTag))
  ) {
    notFound();
  }

  const title =
    selectedTag === "all"
      ? "All notes | NoteHub"
      : `${selectedTag} notes | NoteHub`;

  const description =
    selectedTag === "all"
      ? "Browse and manage all your notes with NoteHub."
      : `Browse and manage your ${selectedTag} notes with NoteHub.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://08-zustand-pi-inky.vercel.app/notes/filter/${selectedTag}`,
      images: [
        {
          url: "https://ac.goit.global/fullstack/react/notehub-og-meta.jpg",
          width: 1536,
          height: 1024,
          alt: "NoteHub application",
        },
      ],
      type: "website",
    },
  };
}

export default async function NotesPage({ params }: NotesPageProps) {
  const { slug } = await params;

  const selectedTag = slug[0];

  if (
    slug.length !== 1 ||
    (selectedTag !== "all" && !tags.includes(selectedTag as NoteTag))
  ) {
    notFound();
  }

  const tag = selectedTag === "all" ? undefined : (selectedTag as NoteTag);

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["notes", 1, "", tag],
    queryFn: () =>
      fetchNotes({
        page: 1,
        perPage: 12,
        search: "",
        tag,
      }),
  });

  if (queryClient.getQueryState(["notes", 1, "", tag])?.status === "error") {
    throw new Error("Failed to fetch notes.");
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <NotesClient key={selectedTag} tag={tag} />
    </HydrationBoundary>
  );
}
