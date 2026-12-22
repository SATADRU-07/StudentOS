"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";
import { computeNextReview, type SpacedRating } from "@/lib/srs";

const SRS_STORAGE_KEY = "studentos_phase6_flashcard_srs";

interface SrsRecord {
  rating: SpacedRating;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
}

export function FlashcardsView() {
  const { flashcardDecks, addFlashcardDeck } = useWorkspace();
  const prefersReducedMotion = useReducedMotion();

  const [deckIdx, setDeckIdx] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [srsMap, setSrsMap] = useState<Record<string, SrsRecord>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(SRS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, SrsRecord>) : {};
    } catch {
      return {};
    }
  });

  // Override edits on cards stored locally
  const [cardEdits, setCardEdits] = useState<Record<string, { front: string; back: string }>>({});

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsMap));
    }
  }, [srsMap]);

  const deck = flashcardDecks[deckIdx];
  const rawCard = deck?.cards[cardIdx];
  const card = rawCard
    ? {
        ...rawCard,
        front: cardEdits[rawCard.id]?.front ?? rawCard.front,
        back: cardEdits[rawCard.id]?.back ?? rawCard.back,
      }
    : undefined;

  const stats = useMemo(() => {
    const allCards = flashcardDecks.flatMap((d) => d.cards);
    const nowIso = new Date().toISOString();
    const dueCount = allCards.filter((c) => {
      const rec = srsMap[c.id];
      return !rec || rec.nextReviewAt <= nowIso;
    }).length;
    const mastered = allCards.filter((c) => srsMap[c.id]?.rating === "Easy").length;
    return { total: allCards.length, dueCount, mastered };
  }, [flashcardDecks, srsMap]);

  const selectDeck = (idx: number) => {
    setDeckIdx(idx);
    setCardIdx(0);
    setFlipped(false);
  };

  const handleRateCard = (rating: SpacedRating) => {
    if (!card || !deck) return;
    const current = srsMap[card.id];
    const next = computeNextReview(current ?? {}, rating);
    setSrsMap((prev) => ({
      ...prev,
      [card.id]: { rating, ...next },
    }));
    setFlipped(false);
    setCardIdx((i) => (i + 1) % deck.cards.length);
  };

  const openCreateModal = () => {
    setEditingCardId(null);
    setTitle(deck?.title ?? "");
    setSubject(deck?.subject ?? "");
    setFront("");
    setBack("");
    setModalOpen(true);
  };

  const openEditModal = () => {
    if (!card || !deck) return;
    setEditingCardId(card.id);
    setTitle(deck.title);
    setSubject(deck.subject);
    setFront(card.front);
    setBack(card.back);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    if (editingCardId) {
      setCardEdits((prev) => ({
        ...prev,
        [editingCardId]: { front: front.trim(), back: back.trim() },
      }));
    } else {
      if (!title.trim()) return;
      addFlashcardDeck({
        title: title.trim(),
        subject: subject.trim() || "General",
        front: front.trim(),
        back: back.trim(),
      });
    }
    setModalOpen(false);
  };

  const currentSrs = card ? srsMap[card.id] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flashcards"
        description="Active recall decks with flip animations and SM-2 spaced repetition ratings."
        actions={
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Card / Deck
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total Cards" value={stats.total} icon={<Layers className="h-4 w-4" />} accent="purple" />
        <StatCard label="Due for Review" value={stats.dueCount} icon={<RotateCcw className="h-4 w-4" />} accent="cyan" />
        <StatCard label="Rated Easy" value={stats.mastered} icon={<Layers className="h-4 w-4" />} accent="success" />
      </div>

      {deck && card ? (
        <>
          <div className="flex flex-wrap gap-2">
            {flashcardDecks.map((d, idx) => (
              <Button
                key={d.id}
                size="sm"
                variant={idx === deckIdx ? "primary" : "secondary"}
                onClick={() => selectDeck(idx)}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                {d.title} ({d.cards.length})
              </Button>
            ))}
          </div>

          <Card elevated className="mx-auto max-w-2xl p-6 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="purple">{deck.subject}</Badge>
                {currentSrs ? (
                  <Badge
                    variant={
                      currentSrs.rating === "Easy"
                        ? "success"
                        : currentSrs.rating === "Medium"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {currentSrs.rating} · Next in {currentSrs.intervalDays}d
                  </Badge>
                ) : (
                  <Badge variant="outline">New Card</Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-[var(--sos-text-secondary)]">
                  Card {cardIdx + 1} / {deck.cards.length}
                </span>
                <button
                  type="button"
                  onClick={openEditModal}
                  aria-label="Edit flashcard"
                  className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <motion.button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              initial={false}
              animate={prefersReducedMotion ? undefined : { rotateX: flipped ? 360 : 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex min-h-52 w-full flex-col items-center justify-center rounded-[var(--sos-radius-lg)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)]/85 p-6 text-center transition-colors hover:border-[var(--sos-border-accent)] cursor-pointer"
            >
              <Badge variant={flipped ? "cyan" : "outline"} className="mb-3">
                {flipped ? "Answer" : "Prompt — Click to flip"}
              </Badge>
              <p className="text-base font-medium leading-relaxed text-[var(--sos-text-primary)] sm:text-lg">
                {flipped ? card.back : card.front}
              </p>
            </motion.button>

            <div className="mt-5 space-y-3">
              <ProgressBar value={((cardIdx + 1) / deck.cards.length) * 100} accent="cyan" />

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="text-xs text-[var(--sos-text-muted)]">Rate recall:</span>
                <Button size="sm" variant="secondary" onClick={() => handleRateCard("Difficult")}>
                  Difficult (1d)
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleRateCard("Medium")}>
                  Medium
                </Button>
                <Button size="sm" variant="primary" onClick={() => handleRateCard("Easy")}>
                  Easy
                </Button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCardIdx((i) => (i - 1 + deck.cards.length) % deck.cards.length);
                    setFlipped(false);
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setFlipped((f) => !f)}>
                  {flipped ? "Show Question" : "Reveal Answer"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCardIdx((i) => (i + 1) % deck.cards.length);
                    setFlipped(false);
                  }}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </>
      ) : (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No flashcard decks yet"
          description="Create your first flashcard deck or generate one from PDFs inside AI Study Hub."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Create Deck
            </Button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCardId ? "Edit Flashcard" : "Create Flashcard"}
      >
        <form onSubmit={handleSave} className="space-y-3 p-6">
          {!editingCardId ? (
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Deck Title"
                className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
              />
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
              />
            </div>
          ) : null}
          <input
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="Question / Front"
            className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
          />
          <textarea
            required
            rows={3}
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Answer / Back"
            className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingCardId ? "Save Card" : "Save Flashcard"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
