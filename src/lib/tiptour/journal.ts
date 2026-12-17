export interface JournalEntry {
  seq: number;
  at: number;
  type: string;
  message: string;
  [key: string]: unknown;
}

export interface Journal {
  entries: JournalEntry[];
  log(type: string, message: string, data?: Record<string, unknown>): JournalEntry;
  render(): string;
}

export function createJournal(now: () => number = () => Date.now()): Journal {
  const entries: JournalEntry[] = [];
  let seq = 0;
  return {
    entries,
    log(type, message, data = {}) {
      const entry: JournalEntry = { seq: ++seq, at: now(), type, message, ...data };
      entries.push(entry);
      return entry;
    },
    render() {
      return entries.map((e) => `${String(e.seq).padStart(2, "0")} [${e.type}] ${e.message}`).join("\n");
    },
  };
}
