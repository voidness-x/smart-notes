"use client";

import { useEffect, useRef, useCallback } from "react";
import { createClient } from "@/auth/client";
import { checkNoteUpdateAction } from "@/actions/notes";
import type { RealtimeChannel } from "@supabase/supabase-js";

export function useRealtimeNote(
  noteId: string | null,
  onNoteChange: (newText: string, newTitle?: string, newTags?: string[]) => void,
  enabled = true,
) {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isLocalUpdateRef = useRef(false);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastUpdatedAtRef = useRef<string>("");
  const useRealtimeRef = useRef(true);

  const stopAll = useCallback(() => {
    if (channelRef.current) {
      createClient().removeChannel(channelRef.current);
      channelRef.current = null;
    }
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    pollingIntervalRef.current = setInterval(async () => {
      if (!noteId || isLocalUpdateRef.current) return;
      try {
        const result = await checkNoteUpdateAction(
          noteId,
          lastUpdatedAtRef.current || new Date(0).toISOString(),
        );
        if (result.hasUpdate && result.text !== undefined) {
          if (result.updatedAt) lastUpdatedAtRef.current = result.updatedAt;
          onNoteChange(result.text, result.title, result.tags);
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 3000);
  }, [noteId, onNoteChange]);

  useEffect(() => {
    if (!noteId || !enabled) {
      stopAll();
      return;
    }

    if (!lastUpdatedAtRef.current) {
      lastUpdatedAtRef.current = new Date().toISOString();
    }

    if (useRealtimeRef.current) {
      const supabase = createClient();
      channelRef.current = supabase
        .channel(`note:${noteId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "Note",
            filter: `id=eq.${noteId}`,
          },
          (payload) => {
            if (isLocalUpdateRef.current) return;
            const next = payload.new as {
              text?: string;
              title?: string;
              tags?: string[];
              updatedAt?: string;
            };
            if (next.updatedAt) lastUpdatedAtRef.current = next.updatedAt;
            onNoteChange(next.text || "", next.title, next.tags);
          },
        )
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            useRealtimeRef.current = false;
            startPolling();
          }
        });
    } else {
      startPolling();
    }

    return stopAll;
  }, [noteId, enabled, onNoteChange, startPolling, stopAll]);

  const markLocalUpdate = useCallback(() => {
    isLocalUpdateRef.current = true;
    setTimeout(() => {
      isLocalUpdateRef.current = false;
    }, 1000);
  }, []);

  return { markLocalUpdate };
}
