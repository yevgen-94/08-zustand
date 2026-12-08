import type { Metadata } from "next";
import { cache } from "react";
import {
  QueryClient,
  dehydrate,
  HydrationBoundary,
} from "@tanstack/react-query";

import { fetchNoteById } from "@/lib/api/notes";
import NoteDetailsClient from "./NoteDetails.client";

interface NoteDetailsPageProps {
  params: Promise<{ id: string }>;
}

const getNote = cache(fetchNoteById);

export async function generateMetadata({
  params,
}: NoteDetailsPageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const note = await getNote(id);

    const title = `${note.title} | NoteHub`;
    const description =
      note.content.trim().slice(0, 160) || "View note details in NoteHub.";

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `https://08-zustand-pi-inky.vercel.app/notes/${id}`,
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
  } catch {
    return {
      title: "Note details | NoteHub",
      description: "View note details in NoteHub.",
    };
  }
}

export default async function NoteDetailsPage({
  params,
}: NoteDetailsPageProps) {
  const { id } = await params;

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["note", id],
    queryFn: () => getNote(id),
  });

  const queryState = queryClient.getQueryState(["note", id]);

  if (queryState?.status === "error") {
    throw new Error("Failed to fetch note details.");
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <NoteDetailsClient />
    </HydrationBoundary>
  );
}
