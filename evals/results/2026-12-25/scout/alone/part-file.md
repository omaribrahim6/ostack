`notes.part` is stored as `.bin` and kept for at least 24 hours. No timer deletes it: a cleanup sweep does, at server startup or when someone requests a later upload. A cut-off upload normally loses its temp file immediately, with a 1-hour sweep as backup. I read the code but ran nothing.

Server paths are under `apps/server/src/`.

## Completed upload, never sent

**Extension:** The file is saved as `pending-<uuid>-bin.bin`.
- `attachmentFileExtension` turns `.part` into `.bin` (`attachmentStore.ts:48-55`). That extension is used for both the ID and the path (`assets/AttachmentUpload.ts:92-94`, `163-167`).
- `.part` is reserved for uploads in progress. The sweep treats any name ending in `.part` as a partial and skips the check that it is a pending file (`attachmentStore.ts:276-287`).
- If the original extension were kept, the file would be deleted after 1 hour, **even if it had been sent** and belonged to a thread.

**When:** It can be deleted once its modified time is more than 24 hours old (`attachmentStore.ts:30`, `297-299`).

**Trigger:** The sweep runs in two places:
- **Server startup**, when the directories are prepared (`config.ts:217-220`, called from `cli/config.ts:375`).
- **A request for a new upload URL**, at most once every 15 minutes (`assets/AttachmentUpload.ts:38`, `72-81`). The first request after a restart always sweeps.

If the server stays up and nobody attaches anything, the file can stay well past 24 hours.

**Earlier deletion:** Removing the attachment from the chat box deletes it right away (`apps/web/src/components/chat/ChatComposer.tsx:1442-1451`). Discarding the draft deletes it once the undo option lapses (`apps/web/src/lib/discardComposerDraft.ts:41-43`, `93`). Both call `deletePendingAttachment` on the server (`ws.ts:3373`, `assets/AttachmentUpload.ts:270-289`).

## Upload cut off halfway

**Extension:** Bytes first go to `pending-<uuid>-bin.bin.<another uuid>.part` (`assets/AttachmentUpload.ts:173-177`, `195`). This is a real `.part` file, added by the server whatever the original name was. The `.bin` file is only created once the byte count matches (`197-205`), so a cut-off upload never produces one.

**When and trigger:** An `Effect.ensuring` step removes the temp file as soon as the upload ends, whether by success, error or interruption (`assets/AttachmentUpload.ts:264-266`). A test covers the interrupted case (`assets/AttachmentUpload.test.ts`, "removes partial streamed uploads when the upload is interrupted").

**Backup:** If the server crashes mid-upload, or that removal fails (its errors are ignored), the `.part` file stays. The same two sweep triggers then delete it once it is more than **1 hour** old (`attachmentStore.ts:31`, `297`).

| | Completed, unsent | Cut off |
|---|---|---|
| On disk | `….bin` | `….bin.<uuid>.part` |
| Normal deletion | Sweep, after 24 hours | Immediately, when the upload ends |
| Backup | None | Sweep, after 1 hour |
