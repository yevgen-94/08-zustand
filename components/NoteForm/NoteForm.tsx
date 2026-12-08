"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { NoteTag } from "@/types/note";
import { createNote, type CreateNoteData } from "@/lib/api/notes";
import { useNoteStore } from "@/lib/store/noteStore";

import css from "./NoteForm.module.css";

function subscribeToHydration(callback: () => void) {
  return useNoteStore.persist.onFinishHydration(callback);
}

function getHydrationSnapshot() {
  return useNoteStore.persist.hasHydrated();
}

function getServerSnapshot() {
  return false;
}

export default function NoteForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const draft = useNoteStore((state) => state.draft);
  const setDraft = useNoteStore((state) => state.setDraft);
  const clearDraft = useNoteStore((state) => state.clearDraft);

  const [formVersion, setFormVersion] = useState(0);

  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerSnapshot,
  );

  const createMutation = useMutation({
  mutationFn: createNote,
  networkMode: "always",
  onSuccess: async () => {
    clearDraft();
    await queryClient.invalidateQueries({ queryKey: ["notes"] });
    router.push("/notes/filter/all");
  },
});

  const formAction = async (formData: FormData) => {
    const note: CreateNoteData = {
      title: String(formData.get("title") ?? ""),
      content: String(formData.get("content") ?? ""),
      tag: formData.get("tag") as NoteTag,
    };

    setDraft(note);

    try {
      await createMutation.mutateAsync(note);
    } catch {
      setFormVersion((version) => version + 1);
    }
  };

  if (!isHydrated) {
    return <p>Loading form...</p>;
  }

  return (
    <form key={formVersion} action={formAction} className={css.form}>
      <div className={css.formGroup}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          className={css.input}
          defaultValue={draft.title}
          onChange={(event) => setDraft({ title: event.target.value })}
          required
          minLength={3}
          maxLength={50}
          disabled={createMutation.isPending}
        />
      </div>

      <div className={css.formGroup}>
        <label htmlFor="content">Content</label>
        <textarea
          id="content"
          name="content"
          className={css.textarea}
          defaultValue={draft.content}
          onChange={(event) => setDraft({ content: event.target.value })}
          maxLength={500}
          disabled={createMutation.isPending}
        />
      </div>

      <div className={css.formGroup}>
        <label htmlFor="tag">Tag</label>
        <select
          id="tag"
          name="tag"
          className={css.select}
          defaultValue={draft.tag}
          onChange={(event) => setDraft({ tag: event.target.value as NoteTag })}
          required
          disabled={createMutation.isPending}
        >
          <option value="Todo">Todo</option>
          <option value="Work">Work</option>
          <option value="Personal">Personal</option>
          <option value="Meeting">Meeting</option>
          <option value="Shopping">Shopping</option>
        </select>
      </div>

      {createMutation.isError && (
        <p className={css.error} role="alert">
          Failed to create note. Please try again.
        </p>
      )}

      <div className={css.actions}>
        <button
          type="button"
          className={css.cancelButton}
          onClick={() => router.back()}
          disabled={createMutation.isPending}
        >
          Cancel
        </button>

        <button
          type="submit"
          className={css.submitButton}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? "Creating..." : "Create note"}
        </button>
      </div>
    </form>
  );
}
