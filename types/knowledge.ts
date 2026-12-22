export interface ExtractedDocument {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  wordCount: number;
  chunkCount: number;
  extractedText: string;
  chunks: string[];
  folder: "Syllabi" | "Lab Manuals" | "Notes PDF" | "Certificates";
  subject: string;
  previewUrl?: string;
  uploadedAt: string;
  lastViewedAt?: string;
}

export type QuizQuestionType = "mcq" | "true_false" | "fill_blank" | "short_answer";

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface GeneratedQuiz {
  id: string;
  title: string;
  subject: string;
  difficulty: "Easy" | "Medium" | "Hard";
  timeLimitSeconds: number;
  sourceDocName?: string;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  completedAt: string;
}

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  documentIds: string[];
  messages: AiChatMessage[];
  updatedAt: string;
}

export interface AiStatusResponse {
  configured: boolean;
  provider: "gemini" | "openai" | "none";
  chatModel: string | null;
  embeddingModel: string | null;
  supabaseConfigured: boolean;
  message: string | null;
}

export interface NoteVersionEntry {
  id: string;
  title: string;
  body: string;
  savedAt: string;
}

export interface NoteMediaAttachment {
  id: string;
  name: string;
  kind: "pdf" | "image";
  mimeType: string;
  dataUrl: string;
  subject: string;
  topic: string;
  addedAt: string;
}

export interface RichNoteMeta {
  isPinned?: boolean;
  isFavorite?: boolean;
  folder?: string;
  topic?: string;
  shareToken?: string;
  sharePermission?: "private" | "view" | "edit";
  versions?: NoteVersionEntry[];
  attachmentNames?: string[];
  mediaFiles?: NoteMediaAttachment[];
}
